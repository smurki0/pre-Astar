import { createHmac, createPublicKey, verify } from 'crypto';
import type { NextRequest } from 'next/server';
import { db } from '@/lib/db';

// Read-only order monitoring for the store owner.
//
// Two surfaces:
// 1. A public "pulse": an opaque HMAC of the latest order's id + timestamp.
//    It reveals nothing about orders (no count, totals, or customer data);
//    it only changes when a newer order exists, so a poller can notice
//    "something changed" without any credentials.
// 2. Order details, released only to requests signed with the dedicated
//    Ed25519 private key held by the owner's monitoring agent. Only the
//    public key lives here; it cannot be used to sign anything.
const ORDER_MONITOR_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEANEgEPnGIXCZ7EXBJhESKQTlOeMdbWpFW5xAJia26zS8=
-----END PUBLIC KEY-----`;

const SIGNATURE_WINDOW_SECONDS = 300;

function pulseSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    // Fail closed rather than publishing a guessable pulse.
    throw new Error('JWT_SECRET environment variable is required for order monitor');
  }
  return secret;
}

export async function latestOrderPulse(): Promise<string | null> {
  const latest = await db.order.findFirst({
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { id: true, createdAt: true },
  });
  if (!latest) return null;
  return createHmac('sha256', pulseSecret())
    .update(`astar-order-pulse:v1:${latest.id}:${latest.createdAt.toISOString()}`)
    .digest('hex');
}

// Signed message format (must match the monitoring helper exactly):
//   GET\n<pathname + query string>\n<unix timestamp seconds>
// Headers: x-monitor-timestamp, x-monitor-signature (base64 Ed25519).
export function verifyMonitorSignature(request: NextRequest): boolean {
  const timestamp = request.headers.get('x-monitor-timestamp');
  const signature = request.headers.get('x-monitor-signature');
  if (!timestamp || !signature) return false;

  const ts = Number(timestamp);
  if (!Number.isInteger(ts)) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > SIGNATURE_WINDOW_SECONDS) return false;

  let signatureBytes: Buffer;
  try {
    signatureBytes = Buffer.from(signature, 'base64');
  } catch {
    return false;
  }
  if (signatureBytes.length !== 64) return false;

  const { pathname, search } = new URL(request.url);
  const message = Buffer.from(`GET\n${pathname}${search}\n${timestamp}`, 'utf8');
  try {
    return verify(
      null,
      message,
      createPublicKey(ORDER_MONITOR_PUBLIC_KEY),
      signatureBytes,
    );
  } catch {
    return false;
  }
}

export function parseShippingAddress(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Older orders may store a plain-text address; expose it as the line.
    return { address: raw };
  }
  return {};
}

function asString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export interface MonitorOrderInput {
  id: string;
  orderNumber: string;
  createdAt: Date;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  shippingZoneName: string | null;
  notes: string | null;
  shippingAddress: string;
  user: { name: string | null; phone: string | null; email: string } | null;
  items: Array<{
    productName: string;
    variantName: string | null;
    variantColor: string | null;
    variantSize: string | null;
    price: number;
    quantity: number;
    total: number;
  }>;
}

// Whitelisted projection: only what the owner needs to fulfil an order.
export function toMonitorOrder(order: MonitorOrderInput) {
  const addr = parseShippingAddress(order.shippingAddress);
  const fullName =
    asString(addr.fullName) ??
    asString(addr.name) ??
    ([asString(addr.firstName), asString(addr.lastName)].filter(Boolean).join(' ') || null);
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt.toISOString(),
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal,
    shipping: order.shipping,
    discount: order.discount,
    total: order.total,
    shippingZoneName: order.shippingZoneName,
    notes: order.notes,
    customer: {
      name: fullName ?? order.user?.name ?? null,
      phone: asString(addr.phone) ?? order.user?.phone ?? null,
      email: order.user?.email ?? null,
    },
    address: {
      governorate: asString(addr.governorate),
      city: asString(addr.city),
      area: asString(addr.area),
      address: asString(addr.address) ?? asString(addr.addressLine1),
      landmark: asString(addr.landmark),
    },
    items: order.items.map((item) => ({
      productName: item.productName,
      variantName: item.variantName,
      variantColor: item.variantColor,
      variantSize: item.variantSize,
      price: item.price,
      quantity: item.quantity,
      total: item.total,
    })),
  };
}
