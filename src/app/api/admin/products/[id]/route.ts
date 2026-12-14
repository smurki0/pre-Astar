import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { normalizeImages, normalizeVariants } from '@/lib/product-payload';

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
    
    const { 
      nameEn, 
      nameAr, 
      slug, 
      descriptionEn, 
      descriptionAr, 
      price, 
      comparePrice, 
      sku, 
      quantity, 
      categoryId, 
      featured, 
      active, 
      images,
      variants 
    } = body;
    
    // Build update data
    const updateData: Record<string, unknown> = {};
    
    if (nameEn !== undefined) updateData.nameEn = nameEn;
    if (nameAr !== undefined) updateData.nameAr = nameAr;
    if (descriptionEn !== undefined) updateData.descriptionEn = descriptionEn;
    if (descriptionAr !== undefined) updateData.descriptionAr = descriptionAr;
    if (price !== undefined) updateData.price = parseFloat(price) || 0;
    if (comparePrice !== undefined) updateData.comparePrice = comparePrice ? parseFloat(comparePrice) : null;
    if (quantity !== undefined) updateData.quantity = parseInt(quantity) || 0;
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (featured !== undefined) updateData.featured = Boolean(featured);
    if (active !== undefined) updateData.active = Boolean(active);
    
    // Handle SKU update - check for duplicates
    if (sku && sku !== existingProduct.sku) {
      const skuExists = await db.product.findUnique({ where: { sku } });
      if (skuExists) {
        return NextResponse.json(
          { error: `الرقم التسلسلي (SKU) "${sku}" مستخدم بالفعل في منتج آخر` },
          { status: 400 }
        );
      }
      updateData.sku = sku;
    }
    
    // Handle slug update
    if (slug && slug !== existingProduct.slug) {
      const slugExists = await db.product.findUnique({ where: { slug } });
      if (slugExists) {
        return NextResponse.json(
          { error: 'رابط المنتج (slug) مستخدم بالفعل' },
          { status: 400 }
        );
      }
      updateData.slug = slug;
    }
    
    // Validate & normalise images up-front (enforces the 10-image API limit)
    const imagesResult = images !== undefined ? normalizeImages(images) : null;
    if (imagesResult && 'error' in imagesResult) {
      return NextResponse.json({ error: imagesResult.error }, { status: 400 });
    }
    const imageRows = imagesResult && 'rows' in imagesResult ? imagesResult.rows : [];
    const variantRows = variants !== undefined ? normalizeVariants(variants) : [];

    if (categoryId !== undefined) {
      const category = await db.category.findUnique({ where: { id: categoryId }, select: { id: true } });
      if (!category) {
        return NextResponse.json({ error: 'الفئة المختارة غير موجودة، اختر فئة أخرى' }, { status: 400 });
      }
    }

    // Variant SKUs are globally unique; check against OTHER products so a
    // collision is a clear Arabic 400, not a generic 500 mid-save.
    if (variantRows.length > 0) {
      const clash = await db.productVariant.findFirst({
        where: { sku: { in: variantRows.map((v) => v.sku) }, productId: { not: id } },
        select: { sku: true },
      });
      if (clash) {
        return NextResponse.json(
          { error: `كود أحد المتغيرات "${clash.sku}" مستخدم بالفعل في منتج آخر، غيّر الرقم التسلسلي` },
          { status: 400 }
        );
      }
    }

    // Replace images/variants and update atomically: previously the deletes
    // ran first, so a failed update permanently lost the product's images.
    const product = await db.$transaction(async (tx) => {
      if (images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
      }
      if (variants !== undefined) {
        await tx.productVariant.deleteMany({ where: { productId: id } });
      }
      return tx.product.update({
        where: { id },
        data: {
          ...updateData,
          ...(imageRows.length > 0 ? { images: { create: imageRows } } : {}),
          ...(variantRows.length > 0 ? { variants: { create: variantRows } } : {}),
        },
        include: {
          images: { orderBy: { position: 'asc' } },
          variants: true,
          category: true,
        },
      });
    });
    
    return NextResponse.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: 'فشل تحديث المنتج، راجع البيانات وحاول مرة أخرى' },
      { status: 500 }
    );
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
    await db.$transaction([
      db.productImage.deleteMany({ where: { productId: id } }),
      db.productVariant.deleteMany({ where: { productId: id } }),
      db.cartItem.deleteMany({ where: { productId: id } }),
      db.wishlistItem.deleteMany({ where: { productId: id } }),
      db.review.deleteMany({ where: { productId: id } }),
      db.orderItem.updateMany({ where: { productId: id }, data: { productId: null } }),
      db.product.delete({ where: { id } }),
    ]);
    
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
