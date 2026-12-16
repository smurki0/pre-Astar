import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { validateBanner, BANNER_POSITIONS } from '@/lib/banner-payload';

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const position = new URL(request.url).searchParams.get('position');
    if (position && !BANNER_POSITIONS.includes(position as never)) {
      return NextResponse.json({ error: 'موضع البانر غير صالح' }, { status: 400 });
    }
    const banners = await db.banner.findMany({
      where: position ? { position } : {},
      orderBy: [{ position: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
    });
    return NextResponse.json({ banners });
  } catch (error) {
    console.error('Error fetching banners:', error);
    return NextResponse.json({ error: 'فشل تحميل البنرات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const body = await request.json();
    const result = validateBanner(body);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const values = result.values;
    if (values.order === undefined) {
      const last = await db.banner.findFirst({
        where: { position: values.position as string },
        orderBy: { order: 'desc' }, select: { order: true },
      });
      values.order = (last?.order ?? -1) + 1;
    }
    const banner = await db.banner.create({ data: values as never });
    return NextResponse.json(banner);
  } catch (error) {
    console.error('Error creating banner:', error);
    return NextResponse.json({ error: 'فشل إنشاء البانر، راجع البيانات وحاول مرة أخرى' }, { status: 500 });
  }
}
