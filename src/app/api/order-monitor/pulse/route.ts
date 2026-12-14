import { NextResponse } from 'next/server';
import { latestOrderPulse } from '@/lib/order-monitor';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Public, opaque change signal for new orders. Returns only an HMAC of the
// latest order (or null when there are no orders) — no counts, totals, or
// customer data. Details require a signed request to ../orders.
export async function GET() {
  try {
    const pulse = await latestOrderPulse();
    return NextResponse.json(
      { pulse },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Order monitor pulse failed:', error);
    return NextResponse.json(
      { error: 'Monitor unavailable' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
