/**
 * Shared helpers for validating and normalising the product create/update
 * payload. Used by both POST /api/admin/products and PUT /api/admin/products/[id]
 * so the two endpoints can never diverge.
 */
import { MAX_PRODUCT_IMAGES, isValidHexColor } from '@/lib/constants'

export const MAX_COLORS = 30
export const MAX_SIZES = 30
export const MAX_VARIANTS = 300

export type IncomingImage = { id?: string; url: string; alt?: string; color?: string | null }
export type IncomingVariant = {
  id?: string
  name: string
  sku: string
  price?: number | null
  quantity: number
  color?: string | null
  size?: string | null
  colorHex?: string | null
  available?: boolean
}

export type NormalizedImage = { id?: string; url: string; alt: string; color: string | null; position: number }
export type NormalizedVariant = {
  id?: string
  name: string
  sku: string
  price: number | null
  quantity: number
  color: string | null
  size: string | null
  colorHex: string | null
  available: boolean
}

export function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '')
}

export function normalizeSku(value: unknown): string {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}

/** Expand #RGB to #RRGGBB and uppercase; invalid -> null. */
export function normalizeHex(value: unknown): string | null {
  if (!isValidHexColor(value)) return null
  const hex = (value as string).trim().toUpperCase()
  if (hex.length === 4) return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
  return hex
}

/** Normalise a colour name for duplicate detection (Arabic diacritics/case). */
export function normalizeColorName(value: string): string {
  return value.trim().toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
}

export function isValidImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const url = value.trim()
  if (!url || /\s/.test(url)) return false
  if (url.startsWith('/') && !url.startsWith('//')) return true
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch { return false }
}

export function normalizeImages(
  images: unknown
): { error: string } | { rows: NormalizedImage[] } {
  if (images === undefined || images === null) return { rows: [] }
  if (!Array.isArray(images)) return { error: 'صور المنتج غير صالحة' }
  const rows: NormalizedImage[] = []
  const seenUrls = new Set<string>()
  for (const [index, img] of (images as IncomingImage[]).entries()) {
    if (!img || typeof img.url !== 'string' || !img.url.trim()) {
      return { error: `رابط الصورة رقم ${index + 1} فارغ` }
    }
    if (/\.(svg|ico)(\?|#|$)/i.test(img.url.trim())) {
      return { error: `الصورة رقم ${index + 1} بصيغة SVG/ICO غير مدعومة للمنتجات، استخدم JPG أو PNG أو WEBP` }
    }
    if (!isValidImageUrl(img.url)) {
      return { error: `رابط الصورة رقم ${index + 1} غير صالح، استخدم رابطًا يبدأ بـ https:// أو ارفع الصورة من الجهاز` }
    }
    // Same URL twice (shared + a colour, or two colours) is one photo:
    // keep the first assignment only so it never duplicates/misassigns.
    const url = img.url.trim()
    if (seenUrls.has(url)) continue
    seenUrls.add(url)
    rows.push({
      ...(typeof img.id === 'string' && img.id ? { id: img.id } : {}),
      url,
      alt: typeof img.alt === 'string' ? img.alt : '',
      color: typeof img.color === 'string' && img.color.trim() ? img.color.trim() : null,
      position: index,
    })
  }
  const countByGroup = new Map<string, number>()
  for (const row of rows) {
    const key = row.color ?? '__shared__'
    const next = (countByGroup.get(key) ?? 0) + 1
    if (next > MAX_PRODUCT_IMAGES) {
      const label = row.color ? `لون "${row.color}"` : 'الصور المشتركة'
      return { error: `الحد الأقصى ${MAX_PRODUCT_IMAGES} صور لـ ${label}` }
    }
    countByGroup.set(key, next)
  }
  return { rows }
}

export function normalizeVariants(
  variants: unknown
): { error: string } | { rows: NormalizedVariant[] } {
  if (variants === undefined || variants === null) return { rows: [] }
  if (!Array.isArray(variants)) return { error: 'متغيرات المنتج غير صالحة' }
  if (variants.length > MAX_VARIANTS) return { error: `الحد الأقصى ${MAX_VARIANTS} متغير للمنتج` }
  const rows: NormalizedVariant[] = []
  const seenSku = new Set<string>()
  const seenCombo = new Set<string>()
  const colors = new Set<string>()
  const sizes = new Set<string>()
  for (const v of variants as IncomingVariant[]) {
    const sku = normalizeSku(v?.sku)
    if (!sku) return { error: 'أحد المتغيرات بدون رقم تسلسلي (SKU)' }
    if (seenSku.has(sku)) return { error: `كود المتغير "${sku}" مكرر داخل المنتج نفسه` }
    seenSku.add(sku)
    const color = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : null
    const size = typeof v.size === 'string' && v.size.trim() ? v.size.trim() : null
    if (color) colors.add(normalizeColorName(color))
    if (size) sizes.add(size.toUpperCase())
    const combo = `${color ? normalizeColorName(color) : ''}|${size?.toUpperCase() ?? ''}`
    if (seenCombo.has(combo)) return { error: `تركيبة اللون والمقاس مكررة: ${color ?? ''} ${size ?? ''}`.trim() }
    seenCombo.add(combo)
    const quantity = Number(v.quantity)
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isInteger(quantity)) {
      return { error: `كمية المتغير "${sku}" يجب أن تكون عددًا صحيحًا صفرًا أو أكثر` }
    }
    let price: number | null = null
    if (v.price != null && v.price !== ('' as unknown)) {
      price = Number(v.price)
      if (!Number.isFinite(price) || price < 0) return { error: `سعر المتغير "${sku}" غير صالح` }
    }
    rows.push({
      ...(typeof v.id === 'string' && v.id ? { id: v.id } : {}),
      name: typeof v.name === 'string' && v.name.trim() ? v.name.trim() : [color, size].filter(Boolean).join(' - ') || sku,
      sku,
      price,
      quantity,
      color,
      size,
      colorHex: normalizeHex(v.colorHex),
      available: v.available !== false,
    })
  }
  if (colors.size > MAX_COLORS) return { error: `الحد الأقصى ${MAX_COLORS} لون للمنتج` }
  if (sizes.size > MAX_SIZES) return { error: `الحد الأقصى ${MAX_SIZES} مقاس للمنتج` }
  return { rows }
}

/** Validate scalar product fields shared by POST and PUT. */
export function validateProductFields(body: Record<string, unknown>, opts: { partial?: boolean } = {}): { error: string } | { values: Record<string, unknown> } {
  const values: Record<string, unknown> = {}
  const has = (k: string) => body[k] !== undefined
  if (!opts.partial || has('nameAr')) {
    if (typeof body.nameAr !== 'string' || !body.nameAr.trim()) return { error: 'الاسم بالعربية مطلوب' }
    values.nameAr = body.nameAr.trim()
  }
  if (!opts.partial || has('nameEn')) {
    if (typeof body.nameEn !== 'string' || !body.nameEn.trim()) return { error: 'الاسم بالإنجليزية مطلوب' }
    values.nameEn = body.nameEn.trim()
  }
  if (has('descriptionAr')) values.descriptionAr = typeof body.descriptionAr === 'string' ? body.descriptionAr : ''
  if (has('descriptionEn')) values.descriptionEn = typeof body.descriptionEn === 'string' ? body.descriptionEn : ''
  let price: number | undefined
  if (!opts.partial || has('price')) {
    price = Number(body.price)
    if (!Number.isFinite(price) || price <= 0) return { error: 'السعر يجب أن يكون أكبر من صفر' }
    values.price = price
  }
  if (has('comparePrice')) {
    if (body.comparePrice === null || body.comparePrice === '') values.comparePrice = null
    else {
      const compare = Number(body.comparePrice)
      if (!Number.isFinite(compare) || compare < 0) return { error: 'سعر المقارنة غير صالح' }
      if (price !== undefined && compare <= price) return { error: 'سعر المقارنة يجب أن يكون أكبر من السعر الحالي' }
      values.comparePrice = compare
    }
  }
  if (has('quantity')) {
    const quantity = Number(body.quantity)
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isInteger(quantity)) {
      return { error: 'الكمية يجب أن تكون عددًا صحيحًا صفرًا أو أكثر' }
    }
    values.quantity = quantity
  }
  if (!opts.partial || has('sku')) {
    const sku = normalizeSku(body.sku)
    if (!sku) return { error: 'الرقم التسلسلي (SKU) مطلوب' }
    values.sku = sku
  }
  if (!opts.partial || has('categoryId')) {
    if (typeof body.categoryId !== 'string' || !body.categoryId) return { error: 'الفئة مطلوبة، اختر فئة للمنتج' }
    values.categoryId = body.categoryId
  }
  if (has('featured')) values.featured = Boolean(body.featured)
  if (has('active')) values.active = Boolean(body.active)
  return { values }
}
