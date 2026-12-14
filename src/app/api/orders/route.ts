import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { isFeatureEnabled } from '@/lib/feature-settings';

// GET /api/orders - Get user orders
export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const orders = await db.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              include: { images: { take: 1 } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

// POST /api/orders - Create order (requires authentication)
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    // Require authentication for orders
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Please login to continue', requireLogin: true },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { items, shippingAddress, billingAddress, discountCode, paymentMethod, shipping, tax, shippingZoneId } = body;
    
    // Basic payload validation (with sane caps so a script cannot create
    // absurd orders / drain stock counters with quantity=999999)
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }
    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!item?.productId || typeof item.productId !== 'string' || !Number.isInteger(qty) || qty <= 0 || qty > 100) {
        return NextResponse.json({ error: 'Invalid cart item' }, { status: 400 });
      }
    }
    // Shipping address must be a bounded object with the fields fulfilment
    // needs; it is stored as JSON and shown to the admin.
    if (!shippingAddress || typeof shippingAddress !== 'object' || Array.isArray(shippingAddress)
        || JSON.stringify(shippingAddress).length > 2000
        || (billingAddress && JSON.stringify(billingAddress).length > 2000)) {
      return NextResponse.json({ error: 'بيانات الشحن غير صالحة' }, { status: 400 });
    }
    const addr = shippingAddress as Record<string, unknown>;
    const addrName = String(addr.fullName ?? addr.name ?? `${String(addr.firstName ?? '')} ${String(addr.lastName ?? '')}`).trim();
    const addrPhone = String(addr.phone ?? '').trim();
    const addrLine = String(addr.address ?? addr.addressLine1 ?? '').trim();
    if (addrName.length < 2 || addrPhone.length < 10 || addrLine.length < 5) {
      return NextResponse.json({ error: 'الاسم ورقم الهاتف والعنوان مطلوبون لإتمام الطلب' }, { status: 400 });
    }

    // Validate that all products exist (and load their authoritative prices/stock)
    const productIds = [...new Set(items.map((item: { productId: string }) => item.productId))];
    const existingProducts = await db.product.findMany({
      where: { id: { in: productIds }, active: true },
      include: { variants: true },
    });

    const productMap = new Map(existingProducts.map(p => [p.id, p]));
    const missingProductIds = productIds.filter((id: string) => !productMap.has(id));

    if (missingProductIds.length > 0) {
      return NextResponse.json(
        { error: 'Some products in your cart are no longer available. Please refresh and try again.', missingProducts: missingProductIds },
        { status: 400 }
      );
    }

    // Stock enforcement (aggregated per product/variant, since the same item
    // can appear on several lines). The storefront already treats
    // quantity=0 / unavailable variants as sold out; without this check the
    // API accepted any quantity and drove stock counters negative.
    const wantedByProduct = new Map<string, number>();
    const wantedByVariant = new Map<string, number>();
    for (const item of items) {
      wantedByProduct.set(item.productId, (wantedByProduct.get(item.productId) ?? 0) + Number(item.quantity));
      if (item.variantId) {
        wantedByVariant.set(item.variantId, (wantedByVariant.get(item.variantId) ?? 0) + Number(item.quantity));
      }
    }
    for (const [productId, wanted] of wantedByProduct) {
      const product = productMap.get(productId)! as unknown as { quantity: number; nameAr: string; variants: { id: string; available: boolean; quantity: number }[] };
      if (wanted > product.quantity) {
        return NextResponse.json(
          { error: `الكمية المطلوبة من "${product.nameAr}" غير متوفرة حاليًا`, code: 'INSUFFICIENT_STOCK' },
          { status: 400 }
        );
      }
      for (const variant of product.variants) {
        const wantedVariant = wantedByVariant.get(variant.id) ?? 0;
        if (wantedVariant > 0 && (variant.available === false || wantedVariant > variant.quantity)) {
          return NextResponse.json(
            { error: `المقاس/اللون المطلوب من "${product.nameAr}" غير متوفر حاليًا`, code: 'INSUFFICIENT_STOCK' },
            { status: 400 }
          );
        }
      }
    }

    // SECURITY: never trust client-supplied prices. Recompute every line item and
    // the order totals from the database. The client only chooses product/variant
    // and quantity; the price comes from the server.
    const orderItems = items.map((item: { productId: string; variantId: string | null; quantity: number }) => {
      const product = productMap.get(item.productId)!;
      let unitPrice = product.price;
      let variantName: string | null = null;
      let variantColor: string | null = null;
      let variantColorHex: string | null = null;
      let variantSize: string | null = null;
      if (item.variantId) {
        const variant = product.variants.find(v => v.id === item.variantId);
        if (!variant) {
          throw new Error(`Variant not found for product ${item.productId}`);
        }
        unitPrice = variant.price ?? product.price;
        variantName = variant.name;
        // Snapshot the chosen colour/size onto the order line so the admin
        // always sees what the customer ordered, even if the variant changes.
        variantColor = variant.color ?? null;
        variantColorHex = variant.colorHex ?? null;
        variantSize = variant.size ?? null;
      }
      const quantity = Number(item.quantity);
      return {
        productId: item.productId,
        variantId: item.variantId,
        productName: product.nameEn,
        variantName,
        variantColor,
        variantColorHex,
        variantSize,
        price: unitPrice,
        quantity,
        total: unitPrice * quantity,
      };
    });

    const computedSubtotal = orderItems.reduce((sum, i) => sum + i.total, 0);

    // Generate order number
    // Random suffix: a pure timestamp order number is guessable.
    const orderNumber = `EST-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    // Check discount code and recompute the discount amount server-side
    let discountCodeId: string | null = null;
    let computedDiscount = 0;
    if (discountCode && typeof discountCode === 'string' && discountCode.length <= 50) {
      const code = await db.discountCode.findUnique({
        where: { code: discountCode, active: true },
      });

      const now = new Date();
      const withinUsage = !code?.usageLimit || code.usageCount < code.usageLimit;
      const meetsMinOrder = !code?.minOrder || computedSubtotal >= code.minOrder;

      if (code && now >= code.startDate && now <= code.endDate && withinUsage && meetsMinOrder) {
        discountCodeId = code.id;
        if (code.type === 'percentage') {
          computedDiscount = (computedSubtotal * code.value) / 100;
          if (code.maxDiscount) {
            computedDiscount = Math.min(computedDiscount, code.maxDiscount);
          }
        } else {
          computedDiscount = code.value;
        }
        computedDiscount = Math.min(computedDiscount, computedSubtotal);

        // Increment usage
        await db.discountCode.update({
          where: { id: code.id },
          data: { usageCount: { increment: 1 } },
        });
      }
    }

    // SECURITY: never trust the client-supplied shipping amount.
    // Shop rule: delivery inside Alexandria is a fixed EGP 50. Every other
    // governorate has no fixed price; shipping is quoted and confirmed with
    // the customer before dispatch, so it is stored as 0 (to be confirmed)
    // rather than a made-up flat fee. No free-shipping threshold is active.
    void shipping;
    void shippingZoneId;
    void paymentMethod;
    void tax;
    const governorate =
      shippingAddress && typeof shippingAddress === 'object'
        ? String((shippingAddress as Record<string, unknown>).governorate ?? '')
        : '';
    const isAlexandria = governorate === 'الإسكندرية';
    const safeShipping = isAlexandria ? 50 : 0;
    const resolvedZoneId: string | null = null;
    const resolvedZoneName: string | null = governorate
      ? isAlexandria
        ? 'الإسكندرية - توصيل 50 جنيه'
        : `${governorate} - الشحن يُحدد عند تأكيد الطلب`
      : null;

    // No tax is charged; never take a tax amount from the client.
    const safeTax = 0;
    const computedTotal = Math.max(0, computedSubtotal + safeShipping + safeTax - computedDiscount);

    // Create order using server-computed monetary values only
    const order = await db.order.create({
      data: {
        orderNumber,
        userId: user.id,
        shippingAddress: JSON.stringify(shippingAddress),
        billingAddress: billingAddress ? JSON.stringify(billingAddress) : null,
        discountCodeId,
        shippingZoneId: resolvedZoneId,
        shippingZoneName: resolvedZoneName,
        // Cash on delivery only for now, whatever the client sent.
        paymentMethod: 'cod',
        subtotal: computedSubtotal,
        shipping: safeShipping,
        tax: safeTax,
        discount: computedDiscount,
        total: computedTotal,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
      },
    });
    
    // Update product quantities and check for low stock
    for (const item of items) {
      // Decrement the specific variant (size/color) stock so the per-size
      // "remaining pieces" counter on the product card stays accurate.
      if (item.variantId) {
        await db.productVariant.update({
          where: { id: item.variantId },
          data: { quantity: { decrement: Number(item.quantity) } },
        });
      }

      const updatedProduct = await db.product.update({
        where: { id: item.productId },
        data: { quantity: { decrement: item.quantity } },
      });
      
      // Create low stock notification if quantity is low (<= 5)
      if (updatedProduct.quantity <= 5 && updatedProduct.quantity > 0 && await isFeatureEnabled('notify_low_stock')) {
        // Check if low stock notification already exists for this product
        const existingNotification = await db.notification.findFirst({
          where: {
            type: 'low_stock',
            data: { contains: item.productId },
            isRead: false,
          },
        });
        
        if (!existingNotification) {
          await db.notification.create({
            data: {
              type: 'low_stock',
              title: 'مخزون منخفض',
              message: `المنتج "${item.productName}" أوشك على النفاد (${updatedProduct.quantity} متبقي)`,
              data: JSON.stringify({ productId: item.productId, quantity: updatedProduct.quantity }),
              link: `/?view=admin&section=products`,
            },
          });
        }
      }
    }
    
    // Create notification for new order (admin toggle: notify_new_order)
    if (await isFeatureEnabled('notify_new_order')) await db.notification.create({
      data: {
        type: 'new_order',
        title: 'طلب جديد',
        message: `تم استلام طلب جديد #${orderNumber} بقيمة ${computedTotal.toFixed(2)} ج.م`,
        data: JSON.stringify({ orderId: order.id, orderNumber, total: computedTotal }),
        link: `/?view=admin&section=orders`,
      },
    });
    
    return NextResponse.json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    
    // Provide more detailed error message
    let errorMessage = 'Failed to create order';
    if (error instanceof Error) {
      if (error.message.includes('Foreign key constraint')) {
        errorMessage = 'Some products in your cart are no longer available. Please refresh the page and try again.';
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
