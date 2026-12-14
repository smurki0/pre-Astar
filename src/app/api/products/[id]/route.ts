import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/products/[id] - Get single product
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const product = await db.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
        active: true,
      },
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: true,
        category: { select: { id: true, nameEn: true, nameAr: true } },
        reviews: {
          // Public page: moderated reviews only (pending/rejected/spam
          // previously leaked here even though /api/reviews filters them).
          where: { status: 'approved' },
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    
    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }
    
    // Calculate average rating
    const avgRating = product.reviews.length > 0
      ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
      : 0;
    
    const { costPrice: _costPrice, ...publicProduct } = product as typeof product & { costPrice?: number | null };
    void _costPrice;
    return NextResponse.json({
      ...publicProduct,
      avgRating,
      reviewCount: product.reviews.length,
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}
