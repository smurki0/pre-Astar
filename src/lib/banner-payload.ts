import { isValidImageUrl } from '@/lib/product-payload'

export const BANNER_POSITIONS = ['hero', 'sidebar', 'footer'] as const
export type BannerPosition = (typeof BANNER_POSITIONS)[number]

const KNOWN_VIEWS = new Set(['home','shop','categories','product','cart','checkout','account','wishlist','about','contact','shipping','returns','privacy','terms','login','register'])

/** Validate a banner link: internal known view/product path or https URL. */
export function validateBannerLink(link: unknown): { error: string } | { value: string | null } {
  if (link === undefined || link === null || link === '') return { value: null }
  if (typeof link !== 'string') return { error: 'رابط البانر غير صالح' }
  const value = link.trim()
  if (value.startsWith('//')) return { error: 'رابط البانر غير صالح' }
  if (/^https:\/\//i.test(value)) {
    try { new URL(value); return { value } } catch { return { error: 'رابط البانر غير صالح' } }
  }
  if (value.startsWith('/product/') && value.length > 9) return { value }
  if (value === '/' || value.startsWith('/?')) {
    const params = new URLSearchParams(value.slice(2))
    const view = params.get('view')
    if (!view || KNOWN_VIEWS.has(view)) return { value }
    return { error: `رابط داخلي غير معروف: view=${view}` }
  }
  // Bare view names like "shop" or "/categories" map to the storefront view.
  const bare = value.replace(/^\//, '')
  if (KNOWN_VIEWS.has(bare)) return { value: `/?view=${bare}` }
  return { error: 'رابط البانر غير صالح، استخدم رابطًا داخليًا مثل /?view=shop أو رابط https كامل' }
}

function parseDate(value: unknown, endOfDay: boolean): { error: string } | { value: Date | null } {
  if (value === undefined || value === null || value === '') return { value: null }
  if (typeof value !== 'string') return { error: 'تاريخ البانر غير صالح' }
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const date = new Date(dateOnly ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}+02:00` : value)
  if (Number.isNaN(date.getTime())) return { error: 'تاريخ البانر غير صالح' }
  return { value: date }
}

export function validateBanner(body: Record<string, unknown>, opts: { partial?: boolean } = {}):
  { error: string } | { values: Record<string, unknown> } {
  const values: Record<string, unknown> = {}
  for (const key of ['titleEn','titleAr','subtitleEn','subtitleAr','buttonTextEn','buttonTextAr'] as const) {
    if (body[key] !== undefined) {
      if (body[key] !== null && typeof body[key] !== 'string') return { error: 'نصوص البانر غير صالحة' }
      values[key] = typeof body[key] === 'string' && (body[key] as string).trim() ? (body[key] as string).trim() : null
    }
  }
  if (!opts.partial || body.image !== undefined) {
    if (!isValidImageUrl(body.image)) return { error: 'صورة البانر مطلوبة ويجب أن تكون رابطًا صالحًا أو مرفوعة من الجهاز' }
    values.image = (body.image as string).trim()
  }
  if (body.link !== undefined) {
    const link = validateBannerLink(body.link)
    if ('error' in link) return link
    values.link = link.value
  }
  if (!opts.partial || body.position !== undefined) {
    const position = body.position ?? 'hero'
    if (!BANNER_POSITIONS.includes(position as BannerPosition)) {
      return { error: 'موضع البانر غير صالح، اختر: رئيسي أو شريط جانبي أو أسفل الموقع' }
    }
    values.position = position
  }
  if (body.order !== undefined) {
    const order = Number(body.order)
    if (!Number.isInteger(order) || order < 0) return { error: 'ترتيب البانر غير صالح' }
    values.order = order
  }
  let start: Date | null | undefined
  let end: Date | null | undefined
  if (body.startDate !== undefined) {
    const parsed = parseDate(body.startDate, false)
    if ('error' in parsed) return parsed
    start = parsed.value; values.startDate = start
  }
  if (body.endDate !== undefined) {
    const parsed = parseDate(body.endDate, true)
    if ('error' in parsed) return parsed
    end = parsed.value; values.endDate = end
  }
  if (start && end && start > end) return { error: 'تاريخ بداية البانر يجب أن يكون قبل تاريخ النهاية' }
  if (body.active !== undefined) values.active = Boolean(body.active)
  return { values }
}
