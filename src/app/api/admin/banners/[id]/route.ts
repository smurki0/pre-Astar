import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { validateBanner } from '@/lib/banner-payload';
import { deleteBlobUrls } from '@/lib/blob-cleanup';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  const { id } = await params;
  const banner = await db.banner.findUnique({ where: { id } });
  if (!banner) return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
  return NextResponse.json(banner);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const { id } = await params;
    const body = await request.json();
    const existing = await db.banner.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    const result = validateBanner(body, { partial: true });
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const values = result.values;
    const start = values.startDate !== undefined ? values.startDate : existing.startDate;
    const end = values.endDate !== undefined ? values.endDate : existing.endDate;
    if (start && end && (start as Date) > (end as Date)) {
      return NextResponse.json({ error: 'تاريخ بداية البانر يجب أن يكون قبل تاريخ النهاية' }, { status: 400 });
    }
    const banner = await db.banner.update({ where: { id }, data: values as never });
    if (typeof values.image === 'string' && values.image !== existing.image) {
      await deleteBlobUrls([existing.image]);
    }
    return NextResponse.json(banner);
  } catch (error) {
    console.error('Error updating banner:', error);
    return NextResponse.json({ error: 'فشل تحديث البانر، راجع البيانات وحاول مرة أخرى' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const { id } = await params;
    const existing = await db.banner.findUnique({ where: { id }, select: { image: true } });
    if (!existing) return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    await db.banner.delete({ where: { id } });
    await deleteBlobUrls([existing.image]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting banner:', error);
    return NextResponse.json({ error: 'فشل حذف البانر' }, { status: 500 });
  }
}
