import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { normalizeImages, normalizeVariants, slugify, validateProductFields } from '@/lib/product-payload';

// GET /api/admin/products - List all products for admin
export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50') || 50));
    const search = searchParams.get('search');
    
    const where: Record<string, unknown> = {};
    
    if (search) {
      where.OR = [
        { nameEn: { contains: search } },
        { nameAr: { contains: search } },
        { sku: { contains: search } },
      ];
    }
    
    const [products, total] = await Promise.all([
      db.product.findMany({
        where,
        include: {
          images: { orderBy: { position: 'asc' } },
          category: { select: { id: true, nameEn: true, nameAr: true } },
          variants: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.product.count({ where }),
    ]);
    
    return NextResponse.json({
      products,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching admin products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// POST /api/admin/products - Create product
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const { slug, images, variants } = body;
    
    const fields = validateProductFields(body);
    if ('error' in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
    const v = fields.values;
    const category = await db.category.findUnique({ where: { id: v.categoryId as string }, select: { id: true } });
    if (!category) {
      return NextResponse.json({ error: 'الفئة المختارة غير موجودة، اختر فئة أخرى' }, { status: 400 });
    }
    const imagesResult = normalizeImages(images);
    if ('error' in imagesResult) return NextResponse.json({ error: imagesResult.error }, { status: 400 });
    const imageRows = imagesResult.rows.map(({ id: _id, ...row }) => row);
    const variantsResult = normalizeVariants(variants);
    if ('error' in variantsResult) return NextResponse.json({ error: variantsResult.error }, { status: 400 });
    const variantRows = variantsResult.rows.map(({ id: _id, ...row }) => row);
    if (v.active !== false && imageRows.length === 0) {
      return NextResponse.json({ error: 'لا يمكن نشر منتج نشط بدون صورة واحدة على الأقل، أضف صورة أو اجعله غير نشط' }, { status: 400 });
    }
    const totalQuantity = variantRows.length > 0
      ? variantRows.reduce((sum, row) => sum + row.quantity, 0)
      : (v.quantity as number) || 0;

    // Generate slug if not provided; fall back to the SKU when the English
    // name contains no Latin characters (slug would otherwise be empty).
    let productSlug = slugify(typeof slug === 'string' ? slug : '') || slugify(v.nameEn as string) || slugify(v.sku as string) || `product-${Date.now()}`;
    
    // Check if SKU already exists
    const existingProduct = await db.product.findUnique({
      where: { sku: v.sku as string }
    });
    
    if (existingProduct) {
      return NextResponse.json(
        { error: `الرقم التسلسلي (SKU) "${v.sku}" مستخدم بالفعل في منتج آخر` },
        { status: 400 }
      );
    }

    // Variant SKUs are globally unique; a collision used to surface as a
    // generic 500. Name the offending variant SKU up front.
    if (variantRows.length > 0) {
      const clash = await db.productVariant.findFirst({
        where: { sku: { in: variantRows.map((v) => v.sku) } },
        select: { sku: true },
      });
      if (clash) {
        return NextResponse.json(
          { error: `كود أحد المتغيرات "${clash.sku}" مستخدم بالفعل، غيّر الرقم التسلسلي للمنتج` },
          { status: 400 }
        );
      }
    }

    // Make the slug unique automatically instead of failing the whole save
    // when two products share an English name.
    for (let attempt = 2; ; attempt++) {
      const existingSlug = await db.product.findUnique({ where: { slug: productSlug }, select: { id: true } });
      if (!existingSlug) break;
      productSlug = `${slugify(typeof slug === 'string' ? slug : '') || slugify(v.nameEn as string) || slugify(v.sku as string) || 'product'}-${attempt}`;
    }
    
    const product = await db.product.create({
      data: {
        nameEn: v.nameEn as string,
        nameAr: v.nameAr as string,
        slug: productSlug,
        descriptionEn: (v.descriptionEn as string) || '',
        descriptionAr: (v.descriptionAr as string) || '',
        price: v.price as number,
        comparePrice: (v.comparePrice as number | null) ?? null,
        sku: v.sku as string,
        quantity: totalQuantity,
        categoryId: v.categoryId as string,
        featured: Boolean(v.featured),
        active: v.active !== false,
        images: { create: imageRows },
        variants: { create: variantRows },
      },
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: true,
        category: true,
      },
    });
    return NextResponse.json({ ...product, slugAdjusted: productSlug !== (slugify(typeof slug === 'string' ? slug : '') || slugify(v.nameEn as string)) });

  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'فشل إنشاء المنتج، راجع البيانات وحاول مرة أخرى' },
      { status: 500 }
    );
  }
}
