// Shared defaults + parsers for the rotating announcement bar and the
// trust strip under the hero. Values live in the settings table as strings
// (JSON-encoded for structured data) so the admin can edit them without a
// schema change. Used by the storefront, the admin panel and both settings
// API routes so the defaults never drift apart.

export const DEFAULT_ANNOUNCEMENT_MESSAGES_AR = [
  'الدفع عند الاستلام | التوصيل داخل الإسكندرية 50 جنيه، وشحن المحافظات يُحدد عند تأكيد الطلب',
  'اطلبي واتساب بسرعة من صفحة المنتج',
  'إرجاع واستبدال خلال 14 يومًا من تاريخ الشراء عبر واتساب',
]

export const DEFAULT_ANNOUNCEMENT_MESSAGES_EN = [
  'Cash on delivery | Alexandria delivery EGP 50, other governorates quoted on order confirmation',
  'Order quickly on WhatsApp from the product page',
  'Returns & exchanges within 14 days of purchase via WhatsApp',
]

export const DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS = '4'

export const TRUST_ICON_NAMES = [
  'ShieldCheck',
  'Truck',
  'MapPin',
  'MessageCircle',
  'RefreshCcw',
  'Sparkles',
  'Clock',
  'Phone',
  'BadgeCheck',
  'Heart',
] as const

export type TrustIconName = (typeof TRUST_ICON_NAMES)[number]

export interface TrustItem {
  icon: TrustIconName
  title_ar: string
  desc_ar: string
  title_en: string
  desc_en: string
}

export const DEFAULT_TRUST_ITEMS: TrustItem[] = [
  {
    icon: 'ShieldCheck',
    title_ar: 'الدفع عند الاستلام',
    desc_ar: 'من غير دفع مقدم',
    title_en: 'Cash on delivery',
    desc_en: 'No upfront payment',
  },
  {
    icon: 'Truck',
    title_ar: 'التوصيل داخل الإسكندرية 50 جنيه',
    desc_ar: 'توصيل داخل المدينة',
    title_en: 'Alexandria delivery EGP 50',
    desc_en: 'Delivery within the city',
  },
  {
    icon: 'MapPin',
    title_ar: 'شحن المحافظات',
    desc_ar: 'السعر يُحدد عند تأكيد الطلب',
    title_en: 'Shipping to all governorates',
    desc_en: 'Price confirmed before dispatch',
  },
]

export const ANNOUNCEMENT_MESSAGES_AR_DEFAULT = JSON.stringify(DEFAULT_ANNOUNCEMENT_MESSAGES_AR)
export const ANNOUNCEMENT_MESSAGES_EN_DEFAULT = JSON.stringify(DEFAULT_ANNOUNCEMENT_MESSAGES_EN)
export const TRUST_ITEMS_DEFAULT = JSON.stringify(DEFAULT_TRUST_ITEMS)

/** Parse a JSON array of strings; returns [] when missing/invalid. */
export function parseStringList(value: string | undefined | null): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
  } catch {
    return []
  }
}

/**
 * Announcement messages for one language. Falls back to the legacy single
 * announcement_text_* setting, then to the built-in defaults, so older
 * databases (which only have the single text) keep working unchanged.
 */
export function resolveAnnouncementMessages(
  messagesValue: string | undefined | null,
  legacyText: string | undefined | null,
  defaults: string[],
): string[] {
  const messages = parseStringList(messagesValue).map((message) =>
    message === 'استبدال المقاس متاح عبر واتساب'
      ? 'إرجاع واستبدال خلال 14 يومًا من تاريخ الشراء عبر واتساب'
      : message === 'Size exchange available via WhatsApp'
        ? 'Returns & exchanges within 14 days of purchase via WhatsApp'
        : message,
  )
  if (messages.length > 0) return messages
  const legacy = (legacyText || '').trim()
  if (legacy) return [legacy]
  return defaults
}

export function parseTrustItems(value: string | undefined | null): TrustItem[] {
  if (!value) return DEFAULT_TRUST_ITEMS
  try {
    const parsed = JSON.parse(value)
    if (!Array.isArray(parsed)) return DEFAULT_TRUST_ITEMS
    const items = parsed
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        icon: (TRUST_ICON_NAMES as readonly string[]).includes(String(item.icon))
          ? (item.icon as TrustIconName)
          : 'Sparkles',
        title_ar: String(item.title_ar ?? '').trim(),
        desc_ar: String(item.desc_ar ?? '').trim(),
        title_en: String(item.title_en ?? '').trim(),
        desc_en: String(item.desc_en ?? '').trim(),
      }))
      .filter((item) => item.title_ar || item.title_en)
    return items.length > 0 ? items : DEFAULT_TRUST_ITEMS
  } catch {
    return DEFAULT_TRUST_ITEMS
  }
}

// WhatsApp product-order message template (admin-editable). Placeholders:
// {product} {price} {color} {size} {quantity}. Lines whose placeholder has
// no value (e.g. quick order from a card doesn't know colour/size) are
// dropped when rendering.
export const DEFAULT_WHATSAPP_ORDER_MESSAGE_AR = [
  'أهلًا ASTAR | أبو أنس، عايزة أطلب:',
  'المنتج: {product}',
  'السعر: {price} ج.م',
  'اللون: {color}',
  'المقاس: {size}',
  'الكمية: {quantity}',
  'الاسم:',
  'المحافظة والعنوان:',
  'رقم للتواصل:',
].join('\n')

export const DEFAULT_WHATSAPP_ORDER_MESSAGE_EN = [
  'Hello ASTAR | Abu Anas, I would like to order:',
  'Product: {product}',
  'Price: {price} EGP',
  'Colour: {color}',
  'Size: {size}',
  'Quantity: {quantity}',
  'Name:',
  'Governorate & address:',
  'Phone:',
].join('\n')

export interface WhatsAppOrderValues {
  product?: string | null
  price?: string | number | null
  color?: string | null
  size?: string | null
  quantity?: string | number | null
}

/** Render the admin template, dropping lines with missing placeholder values. */
export function renderWhatsAppOrderMessage(
  template: string | undefined | null,
  values: WhatsAppOrderValues,
  fallback: string = DEFAULT_WHATSAPP_ORDER_MESSAGE_AR,
): string {
  const source = (template || '').trim() ? (template as string) : fallback
  const map: Record<string, string> = {
    product: values.product?.toString().trim() ?? '',
    price:
      values.price === null || values.price === undefined || values.price === ''
        ? ''
        : typeof values.price === 'number'
          ? values.price.toLocaleString()
          : values.price.toString().trim(),
    color: values.color?.toString().trim() ?? '',
    size: values.size?.toString().trim() ?? '',
    quantity:
      values.quantity === null || values.quantity === undefined || values.quantity === ''
        ? ''
        : values.quantity.toString().trim(),
  }
  return source
    .split('\n')
    .filter((line) => {
      const placeholders = line.match(/\{(product|price|color|size|quantity)\}/g) || []
      return placeholders.every((p) => map[p.slice(1, -1)] !== '')
    })
    .map((line) =>
      line.replace(/\{(product|price|color|size|quantity)\}/g, (_, key: string) => map[key]),
    )
    .join('\n')
    .trim()
}

/** Full wa.me href for a product order, or '#' when no number is configured. */
export function whatsappOrderHref(
  phone: string | undefined | null,
  template: string | undefined | null,
  values: WhatsAppOrderValues,
  fallback: string = DEFAULT_WHATSAPP_ORDER_MESSAGE_AR,
): string {
  const digits = (phone || '').replace(/\D/g, '')
  if (!digits) return '#'
  const text = renderWhatsAppOrderMessage(template, values, fallback)
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

/** Rotation interval in ms, clamped to a sensible 2–30 seconds. */
export function announcementIntervalMs(value: string | undefined | null): number {
  const seconds = parseFloat(value || '')
  if (!Number.isFinite(seconds)) return 4000
  return Math.min(30, Math.max(2, seconds)) * 1000
}
