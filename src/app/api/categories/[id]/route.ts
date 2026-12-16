import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { validateCategory } from '@/lib/category-payload';
import { deleteBlobUrls } from '@/lib/blob-cleanup';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = await db.category.findUnique({
    where: { id },
    include: { parent: true, children: true, _count: { select: { products: true } } },
  });
  if (!category) return NextResponse.json({ error: 'الفئة غير موجودة' }, { status: 404 });
  return NextResponse.json(category);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const { id } = await params;
    const body = await request.json();
    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'الفئة غير موجودة' }, { status: 404 });
    const result = validateCategory(body, { partial: true });
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const values = result.values;
    if (values.parentId === id) return NextResponse.json({ error: 'لا يمكن أن تكون الفئة أبًا لنفسها' }, { status: 400 });
    if (values.parentId) {
      const parent = await db.category.findUnique({ where: { id: values.parentId as string }, select: { id: true, parentId: true } });
      if (!parent) return NextResponse.json({ error: 'الفئة الأب غير موجودة' }, { status: 400 });
      if (parent.parentId === id) return NextResponse.json({ error: 'لا يمكن إنشاء حلقة في الفئات الأب' }, { status: 400 });
    }
    if (values.slug && values.slug !== existing.slug) {
      const clash = await db.category.findFirst({ where: { slug: values.slug as string, NOT: { id } } });
      if (clash) return NextResponse.json({ error: `رابط الفئة "${values.slug}" مستخدم بالفعل` }, { status: 400 });
    }
    const category = await db.category.update({
      where: { id }, data: values as never,
      include: { _count: { select: { products: true } } },
    });
    if (values.image !== undefined && values.image !== existing.image) await deleteBlobUrls([existing.image]);
    return NextResponse.json(category);
  } catch (error) {
    console.error('Error updating category:', error);
    return NextResponse.json({ error: 'فشل تحديث الفئة، راجع البيانات وحاول مرة أخرى' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const { id } = await params;
    const existing = await db.category.findUnique({ where: { id }, select: { image: true } });
    if (!existing) return NextResponse.json({ error: 'الفئة غير موجودة' }, { status: 404 });
    const productsCount = await db.product.count({ where: { categoryId: id } });
    if (productsCount > 0) {
      return NextResponse.json(
        { error: `لا يمكن حذف فئة بها ${productsCount} منتج، انقل المنتجات أو احذفها أولًا` },
        { status: 400 }
      );
    }
    await db.category.updateMany({ where: { parentId: id }, data: { parentId: null } });
    await db.category.delete({ where: { id } });
    await deleteBlobUrls([existing.image]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json({ error: 'فشل حذف الفئة' }, { status: 500 });
  }
}
