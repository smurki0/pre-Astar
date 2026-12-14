import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { isFeatureEnabled } from '@/lib/feature-settings'

// GET - Fetch reviews for a product or all featured reviews
export async function GET(request: NextRequest) {
  try {
    // Admin toggle: enable_reviews — no public reviews while off.
    if (!(await isFeatureEnabled('enable_reviews'))) {
      return NextResponse.json({
        reviews: [],
        disabled: true,
        stats: { averageRating: 0, totalReviews: 0, breakdown: [0, 0, 0, 0, 0] },
      })
    }
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get('productId')
    const featured = searchParams.get('featured')
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10') || 10))
    const offset = Math.max(0, parseInt(searchParams.get('offset') || '0') || 0)

    if (productId) {
      // Fetch reviews for a specific product
      const reviews = await db.review.findMany({
        // Public list shows moderated/approved reviews only.
        where: { productId, status: 'approved' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: true,
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      })

      // Calculate rating stats
      const stats = await db.review.aggregate({
        where: { productId, status: 'approved' },
        _avg: { rating: true },
        _count: { id: true },
      })

      // Get rating breakdown
      const breakdown = await db.review.groupBy({
        by: ['rating'],
        where: { productId, status: 'approved' },
        _count: { rating: true },
      })

      const ratingBreakdown = [0, 0, 0, 0, 0] // 1, 2, 3, 4, 5 stars
      breakdown.forEach((b) => {
        ratingBreakdown[b.rating - 1] = b._count.rating
      })

      return NextResponse.json({
        reviews,
        stats: {
          averageRating: stats._avg.rating || 0,
          totalReviews: stats._count.id,
          breakdown: ratingBreakdown.reverse(), // 5, 4, 3, 2, 1
        }
      })
    }

    // Fetch featured reviews for testimonials section
    const reviews = await db.review.findMany({
      where: featured === 'true'
        ? { rating: { gte: 4 }, status: 'approved' }
        : { status: 'approved' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        },
        product: {
          select: {
            id: true,
            nameAr: true,
            nameEn: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    })

    return NextResponse.json({ reviews })
  } catch (error) {
    console.error('Error fetching reviews:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    )
  }
}

// POST - Create a new review
export async function POST(request: NextRequest) {
  try {
    // Admin toggle: enable_reviews — block submissions while off.
    if (!(await isFeatureEnabled('enable_reviews'))) {
      return NextResponse.json(
        { error: 'Reviews are currently disabled', errorAr: 'التقييمات متوقفة حاليًا' },
        { status: 403 }
      )
    }

    // Must be signed in; the reviewer is taken from the session,
    // never from the request body.
    const authUser = await requireAuth(request)
    if (authUser instanceof NextResponse) {
      return NextResponse.json(
        { error: 'يجب تسجيل الدخول لإضافة تقييم' },
        { status: 401 }
      )
    }
    const userId = authUser.id

    const body = await request.json()
    const { productId, rating, title, comment } = body

    // Validate required fields
    if (!productId || !rating || !comment) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (typeof comment !== 'string' || comment.trim().length === 0 || comment.length > 2000
        || (title !== undefined && title !== null && (typeof title !== 'string' || title.length > 120))) {
      return NextResponse.json({ error: 'Invalid review text' }, { status: 400 })
    }
    // Validate rating range (integer stars only)
    if (!Number.isInteger(Number(rating)) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await db.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if product exists
    const product = await db.product.findFirst({
      where: { id: productId, active: true },
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Check if user has already reviewed this product
    const existingReview = await db.review.findUnique({
      where: {
        userId_productId: { userId, productId },
      },
    })

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this product' },
        { status: 400 }
      )
    }

    // Check if user has purchased this product (for verified badge)
    const hasPurchased = await db.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: 'delivered',
        },
      },
    })

    // Create the review
    const review = await db.review.create({
      data: {
        userId,
        productId,
        rating: parseInt(rating),
        title: title || null,
        comment,
        verified: !!hasPurchased,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        }
      }
    })

    // Create notification for new review
    await db.notification.create({
      data: {
        type: 'new_review',
        title: 'تقييم جديد',
        message: `${user.name || 'مستخدم'} قام بتقييم ${product.nameAr} بـ ${rating} نجوم`,
        data: JSON.stringify({ reviewId: review.id, productId, rating, userId }),
        link: `/?view=admin&section=reviews`,
      },
    })

    return NextResponse.json({ review }, { status: 201 })
  } catch (error) {
    console.error('Error creating review:', error)
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    )
  }
}
