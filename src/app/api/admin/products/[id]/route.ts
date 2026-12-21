import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { normalizeImages, normalizeVariants, slugify, validateProductFields } from '@/lib/product-payload';
import { deleteBlobUrls } from '@/lib/blob-cleanup';

// GET /api/admin/products/[id] - Get single product
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    
    const product = await db.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { position: 'asc' } },
        category: true,
        variants: true,
      },
    });
    
    if (!product) {
      return NextResponse.json(
        { error: 'المنتج غير موجود' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/products/[id] - Update product
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const { id } = await params;
    const body = await request.json();
    const existingProduct = await db.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });
    if (!existingProduct) return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });

    // Optimistic concurrency: the edit form sends the updatedAt it loaded.
    // A sale or another edit in between must not be silently overwritten.
    if (typeof body.expectedUpdatedAt === 'string' && body.expectedUpdatedAt) {
      if (new Date(body.expectedUpdatedAt).getTime() !== existingProduct.updatedAt.getTime()) {
        return NextResponse.json(
          { error: 'تم تعديل المنتج أو بيع جزء منه أثناء فتحك نافذة التعديل، أغلقها وافتح المنتج من جديد لترى أحدث بيانات' },
          { status: 409 }
        );
      }
    }

    const partial = body.nameAr === undefined && body.nameEn === undefined && body.price === undefined;
    const fields = validateProductFields(
      partial ? body : { ...body, quantity: body.quantity ?? existingProduct.quantity },
      { partial }
    );
    if ('error' in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
    const updateData: Record<string, unknown> = { ...fields.values };
    // comparePrice must stay above the effective price even on partial edits.
    const effectivePrice = (updateData.price as number) ?? existingProduct.price;
    const effectiveCompare = updateData.comparePrice !== undefined ? updateData.comparePrice : existingProduct.comparePrice;
    if (effectiveCompare != null && (effectiveCompare as number) <= effectivePrice) {
      return NextResponse.json({ error: 'سعر المقارنة يجب أن يكون أكبر من السعر الحالي' }, { status: 400 });
    }

    if (updateData.sku && updateData.sku !== existingProduct.sku) {
      const skuExists = await db.product.findUnique({ where: { sku: updateData.sku as string } });
      if (skuExists) return NextResponse.json({ error: `الرقم التسلسلي (SKU) "${updateData.sku}" مستخدم بالفعل في منتج آخر` }, { status: 400 });
    }
    if (typeof body.slug === 'string' && body.slug.trim()) {
      const cleanSlug = slugify(body.slug);
      if (!cleanSlug) return NextResponse.json({ error: 'رابط المنتج (slug) غير صالح، استخدم حروفًا إنجليزية وأرقامًا وشرطات' }, { status: 400 });
      if (cleanSlug !== existingProduct.slug) {
        const slugExists = await db.product.findUnique({ where: { slug: cleanSlug } });
        if (slugExists) return NextResponse.json({ error: 'رابط المنتج (slug) مستخدم بالفعل' }, { status: 400 });
        updateData.slug = cleanSlug;
      }
    }
    if (updateData.categoryId !== undefined) {
      const category = await db.category.findUnique({ where: { id: updateData.categoryId as string }, select: { id: true } });
      if (!category) return NextResponse.json({ error: 'الفئة المختارة غير موجودة، اختر فئة أخرى' }, { status: 400 });
    }

    const imagesResult = body.images !== undefined ? normalizeImages(body.images) : null;
    if (imagesResult && 'error' in imagesResult) return NextResponse.json({ error: imagesResult.error }, { status: 400 });
    const imageRows = imagesResult && 'rows' in imagesResult ? imagesResult.rows : null;
    const variantsResult = body.variants !== undefined ? normalizeVariants(body.variants) : null;
    if (variantsResult && 'error' in variantsResult) return NextResponse.json({ error: variantsResult.error }, { status: 400 });
    const variantRows = variantsResult && 'rows' in variantsResult ? variantsResult.rows : null;

    const willBeActive = updateData.active !== undefined ? Boolean(updateData.active) : existingProduct.active;
    const finalImageCount = imageRows ? imageRows.length : existingProduct.images.length;
    if (willBeActive && finalImageCount === 0 && !partial) {
      return NextResponse.json({ error: 'لا يمكن نشر منتج نشط بدون صورة واحدة على الأقل، أضف صورة أو اجعله غير نشط' }, { status: 400 });
    }
    if (variantRows) {
      updateData.quantity = variantRows.reduce((sum, row) => sum + row.quantity, 0);
      if (variantRows.length > 0) {
        const clash = await db.productVariant.findFirst({
          where: { sku: { in: variantRows.map((v) => v.sku) }, productId: { not: id } },
          select: { sku: true },
        });
        if (clash) return NextResponse.json({ error: `كود أحد المتغيرات "${clash.sku}" مستخدم بالفعل في منتج آخر، غيّر الرقم التسلسلي` }, { status: 400 });
      }
    }

    const removedImageUrls: string[] = [];
    const product = await db.$transaction(async (tx) => {
      // Reconcile variants by identity (id, else SKU) so live carts keep
      // pointing at the same variant rows across edits.
      if (variantRows) {
        const existingById = new Map(existingProduct.variants.map((v) => [v.id, v]));
        const existingBySku = new Map(existingProduct.variants.map((v) => [v.sku.toUpperCase(), v]));
        const keptIds = new Set<string>();
        // Phase 1: park matched variants on temporary SKUs so a payload that
        // swaps SKUs between existing variants (e.g. colour order changed in
        // the form) cannot hit the unique sku constraint mid-transaction.
        const matches = variantRows.map((row) => (row.id && existingById.get(row.id)) || existingBySku.get(row.sku) || null);
        for (const [i, match] of matches.entries()) {
          if (match && match.sku !== variantRows[i].sku) {
            await tx.productVariant.update({ where: { id: match.id }, data: { sku: `__tmp__${match.id}` } });
          }
        }
        const removedEarly = existingProduct.variants.filter((v) => !matches.some((m) => m?.id === v.id));
        if (removedEarly.length > 0) {
          await tx.cartItem.deleteMany({ where: { variantId: { in: removedEarly.map((v) => v.id) } } });
          await tx.productVariant.deleteMany({ where: { id: { in: removedEarly.map((v) => v.id) } } });
        }
        for (const [i, row] of variantRows.entries()) {
          const { id: rowId, ...data } = row;
          const match = matches[i];
          if (match) {
            keptIds.add(match.id);
            await tx.productVariant.update({ where: { id: match.id }, data });
          } else {
            const created: { id: string } = await tx.productVariant.create({ data: { ...data, productId: id } });
            keptIds.add(created.id);
          }
        }
        const removed = existingProduct.variants.filter((v) => !keptIds.has(v.id));
        if (removed.length > 0) {
          await tx.cartItem.deleteMany({ where: { variantId: { in: removed.map((v) => v.id) } } });
          await tx.productVariant.deleteMany({ where: { id: { in: removed.map((v) => v.id) } } });
        }
      }
      // Reconcile images by identity (id, else url+color), preserving order.
      if (imageRows) {
        const existingById = new Map(existingProduct.images.map((i) => [i.id, i]));
        const existingByKey = new Map(existingProduct.images.map((i) => [`${i.url}|${i.color ?? ''}`, i]));
        const keptIds = new Set<string>();
        for (const row of imageRows) {
          const { id: rowId, ...data } = row;
          const match = (rowId && existingById.get(rowId)) || existingByKey.get(`${row.url}|${row.color ?? ''}`);
          if (match && !keptIds.has(match.id)) {
            keptIds.add(match.id);
            await tx.productImage.update({ where: { id: match.id }, data });
          } else {
            const created: { id: string } = await tx.productImage.create({ data: { ...data, productId: id } });
            keptIds.add(created.id);
          }
        }
        const removed = existingProduct.images.filter((i) => !keptIds.has(i.id));
        removedImageUrls.push(...removed.map((i) => i.url));
        if (removed.length > 0) await tx.productImage.deleteMany({ where: { id: { in: removed.map((i) => i.id) } } });
      }
      return tx.product.update({
        where: { id },
        data: updateData,
        include: { images: { orderBy: { position: 'asc' } }, variants: true, category: true },
      });
    });
    await deleteBlobUrls(removedImageUrls);
    return NextResponse.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'فشل تحديث المنتج، راجع البيانات وحاول مرة أخرى' }, { status: 500 });
  }
}

// DELETE /api/admin/products/[id] - Delete product
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    
    // Check if product exists
    const existingProduct = await db.product.findUnique({
      where: { id },
    });
    
    if (!existingProduct) {
      return NextResponse.json(
        { error: 'المنتج غير موجود' },
        { status: 404 }
      );
    }
    
    // Remove the product and all of its dependent rows in a single transaction.
    // Order history is PRESERVED: each OrderItem already stores a snapshot
    // (productName, variant colour/size/price), so we only detach the product
    // reference (productId -> NULL) instead of deleting the order line.
    const imageUrls = (await db.productImage.findMany({ where: { productId: id }, select: { url: true } })).map((i) => i.url);
    await db.$transaction([
      db.productImage.deleteMany({ where: { productId: id } }),
      db.productVariant.deleteMany({ where: { productId: id } }),
      db.cartItem.deleteMany({ where: { productId: id } }),
      db.wishlistItem.deleteMany({ where: { productId: id } }),
      db.review.deleteMany({ where: { productId: id } }),
      db.orderItem.updateMany({ where: { productId: id }, data: { productId: null } }),
      db.product.delete({ where: { id } }),
    ]);
    
    await deleteBlobUrls(imageUrls);
    return NextResponse.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: 'Failed to delete product', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/products/[id] - Partial update (for toggles)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const body = await request.json();
    
    const updateData: Record<string, unknown> = {};
    
    if (body.featured !== undefined) updateData.featured = Boolean(body.featured);
    if (body.active !== undefined) updateData.active = Boolean(body.active);
    
    const product = await db.product.update({
      where: { id },
      data: updateData,
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: true,
      },
    });
    
    return NextResponse.json(product);
  } catch (error) {
    console.error('Error patching product:', error);
    return NextResponse.json(
      { error: 'فشل تحديث المنتج، راجع البيانات وحاول مرة أخرى' },
      { status: 500 }
    );
  }
}
