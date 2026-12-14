import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { normalizeImages, normalizeVariants } from '@/lib/product-payload';

// GET /api/admin/products - List all products for admin
export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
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
      images, 
      variants, 
      featured, 
      active 
    } = body;
    
    // Validation — name the exact missing field in Arabic so the admin
    // toast tells Mohammed what to fix instead of a generic failure.
    const missing: string[] = [];
    if (!nameAr?.trim()) missing.push('الاسم بالعربية');
    if (!nameEn?.trim()) missing.push('الاسم بالإنجليزية');
    if (!sku?.trim()) missing.push('الرقم التسلسلي (SKU)');
    if (!categoryId) missing.push('الفئة');
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `حقول مطلوبة ناقصة: ${missing.join('، ')}` },
        { status: 400 }
      );
    }
    if (!(parseFloat(price) > 0)) {
      return NextResponse.json({ error: 'السعر يجب أن يكون أكبر من صفر' }, { status: 400 });
    }
    const category = await db.category.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!category) {
      return NextResponse.json({ error: 'الفئة المختارة غير موجودة، اختر فئة أخرى' }, { status: 400 });
    }

    // Validate & normalise images (enforces the 10-image limit at the API layer)
    const imagesResult = normalizeImages(images);
    if ('error' in imagesResult) {
      return NextResponse.json({ error: imagesResult.error }, { status: 400 });
    }
    const imageRows = imagesResult.rows;
    const variantRows = normalizeVariants(variants);
    
    // Generate slug if not provided; fall back to the SKU when the English
    // name contains no Latin characters (slug would otherwise be empty).
    const slugify = (v: string) => v.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
    let productSlug = slugify(slug || '') || slugify(nameEn) || slugify(sku) || `product-${Date.now()}`;
    
    // Check if SKU already exists
    const existingProduct = await db.product.findUnique({
      where: { sku }
    });
    
    if (existingProduct) {
      return NextResponse.json(
        { error: `الرقم التسلسلي (SKU) "${sku}" مستخدم بالفعل في منتج آخر` },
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
      productSlug = `${slugify(slug || '') || slugify(nameEn) || slugify(sku) || 'product'}-${attempt}`;
    }
    
    const product = await db.product.create({
      data: {
        nameEn,
        nameAr,
        slug: productSlug,
        descriptionEn: descriptionEn || '',
        descriptionAr: descriptionAr || '',
        price: parseFloat(price) || 0,
        comparePrice: comparePrice ? parseFloat(comparePrice) : null,
        sku,
        quantity: parseInt(quantity) || 0,
        categoryId,
        featured: featured || false,
        active: active !== false,
        images: { create: imageRows },
        variants: { create: variantRows },
      },
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: true,
        category: true,
      },
    });
    
    return NextResponse.json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'فشل إنشاء المنتج، راجع البيانات وحاول مرة أخرى' },
      { status: 500 }
    );
  }
}
