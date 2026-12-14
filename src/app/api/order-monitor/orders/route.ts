import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  latestOrderPulse,
  toMonitorOrder,
  verifyMonitorSignature,
} from '@/lib/order-monitor';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Signed, read-only order details for the owner's monitoring agent.
// Query params:
//   since   ISO timestamp; only orders after it are returned (ascending).
//           Omit to get the most recent orders (descending, for baseline).
//   sinceId order id tie-breaker for orders sharing the `since` timestamp.
//   limit   1-50, default 20.
export async function GET(request: NextRequest) {
  if (!verifyMonitorSignature(request)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const { searchParams } = new URL(request.url);
  const sinceRaw = searchParams.get('since');
  const sinceId = searchParams.get('sinceId');
  const limit = Math.min(
    50,
    Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20),
  );

  let since: Date | null = null;
  if (sinceRaw) {
    since = new Date(sinceRaw);
    if (Number.isNaN(since.getTime())) {
      return NextResponse.json(
        { error: 'Invalid since timestamp' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  }

  try {
    const orders = await db.order.findMany({
      where: since
        ? {
            OR: [
              { createdAt: { gt: since } },
              ...(sinceId ? [{ createdAt: since, id: { gt: sinceId } }] : []),
            ],
          }
        : undefined,
      orderBy: since
        ? [{ createdAt: 'asc' }, { id: 'asc' }]
        : [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      include: {
        items: true,
        user: { select: { name: true, phone: true, email: true } },
      },
    });

    return NextResponse.json(
      {
        orders: orders.map(toMonitorOrder),
        pulse: await latestOrderPulse(),
        serverTime: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Order monitor details failed:', error);
    return NextResponse.json(
      { error: 'Monitor unavailable' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
