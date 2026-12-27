import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { validateCategory } from '@/lib/category-payload';

async function listCategories(includeInactive: boolean) {
  const categories = await db.category.findMany({
    where: includeInactive ? {} : { active: true },
    include: {
      _count: { select: { products: { where: { active: true } }, additionalProducts: { where: { active: true } } } },
      children: { select: { id: true, _count: { select: { products: { where: { active: true } } } } } },
    },
    orderBy: [{ order: 'asc' }, { nameEn: 'asc' }],
  });
  // Parent counts include direct children so a parent with products only in
  // subcategories is not shown as empty.
  return categories.map((c) => ({
    ...c,
    _count: { products: c._count.products + c._count.additionalProducts + c.children.reduce((sum, ch) => sum + ch._count.products, 0) },
  }));
}

export async function GET(request: NextRequest) {
  try {
    const admin = new URL(request.url).searchParams.get('admin') === '1';
    if (admin) {
      const authResult = await requireAdmin(request);
      if (authResult instanceof NextResponse) return authResult;
    }
    return NextResponse.json(await listCategories(admin));
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json({ error: 'فشل تحميل الفئات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;
  try {
    const body = await request.json();
    const result = validateCategory(body);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const values = result.values;
    if (values.parentId) {
      const parent = await db.category.findUnique({ where: { id: values.parentId as string }, select: { id: true } });
      if (!parent) return NextResponse.json({ error: 'الفئة الأب غير موجودة' }, { status: 400 });
    }
    const existing = await db.category.findUnique({ where: { slug: values.slug as string } });
    if (existing) return NextResponse.json({ error: `رابط الفئة "${values.slug}" مستخدم بالفعل` }, { status: 400 });
    if (values.order === undefined) {
      const last = await db.category.findFirst({ orderBy: { order: 'desc' }, select: { order: true } });
      values.order = (last?.order ?? -1) + 1;
    }
    const category = await db.category.create({
      data: values as never,
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json(category);
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json({ error: 'فشل إنشاء الفئة، راجع البيانات وحاول مرة أخرى' }, { status: 500 });
  }
}
