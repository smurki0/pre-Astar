import { isValidImageUrl, slugify } from '@/lib/product-payload'

export function validateCategory(body: Record<string, unknown>, opts: { partial?: boolean } = {}):
  { error: string } | { values: Record<string, unknown> } {
  const values: Record<string, unknown> = {}
  if (!opts.partial || body.nameAr !== undefined) {
    if (typeof body.nameAr !== 'string' || !body.nameAr.trim()) return { error: 'اسم الفئة بالعربية مطلوب' }
    values.nameAr = body.nameAr.trim()
  }
  if (!opts.partial || body.nameEn !== undefined) {
    if (typeof body.nameEn !== 'string' || !body.nameEn.trim()) return { error: 'اسم الفئة بالإنجليزية مطلوب' }
    values.nameEn = body.nameEn.trim()
  }
  if (body.slug !== undefined && body.slug !== null && body.slug !== '') {
    if (typeof body.slug !== 'string') return { error: 'رابط الفئة غير صالح' }
    const slug = slugify(body.slug)
    if (slug.length < 2) return { error: 'رابط الفئة قصير جدًا، استخدم كلمة إنجليزية كاملة' }
    values.slug = slug
  } else if (!opts.partial) {
    const slug = slugify(String(values.nameEn ?? ''))
    if (slug.length < 2) return { error: 'تعذر توليد رابط للفئة من الاسم الإنجليزي، اكتب رابطًا يدويًا' }
    values.slug = slug
  }
  for (const key of ['descriptionAr','descriptionEn'] as const) {
    if (body[key] !== undefined) values[key] = typeof body[key] === 'string' && body[key].trim() ? body[key].trim() : null
  }
  if (body.image !== undefined) {
    if (body.image === null || body.image === '') values.image = null
    else if (!isValidImageUrl(body.image)) return { error: 'رابط صورة الفئة غير صالح، ارفع الصورة أو استخدم رابط https كامل' }
    else if (/\.svg(\?|$)/i.test(body.image as string)) return { error: 'صور SVG غير مدعومة لصور الفئات، استخدم JPG أو PNG أو WebP' }
    else values.image = (body.image as string).trim()
  }
  if (body.parentId !== undefined) values.parentId = typeof body.parentId === 'string' && body.parentId ? body.parentId : null
  if (body.order !== undefined) {
    const order = Number(body.order)
    if (!Number.isInteger(order) || order < 0) return { error: 'ترتيب الفئة غير صالح' }
    values.order = order
  }
  if (body.active !== undefined) values.active = Boolean(body.active)
  return { values }
}
