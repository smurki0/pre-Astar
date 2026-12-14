// Shared defaults + parsers for the rotating announcement bar and the
// trust strip under the hero. Values live in the settings table as strings
// (JSON-encoded for structured data) so the admin can edit them without a
// schema change. Used by the storefront, the admin panel and both settings
// API routes so the defaults never drift apart.

export const DEFAULT_ANNOUNCEMENT_MESSAGES_AR = [
  'الدفع عند الاستلام | التوصيل داخل الإسكندرية 50 جنيه، وشحن المحافظات يُحدد عند تأكيد الطلب',
  'اطلبي واتساب بسرعة من صفحة المنتج',
  'استبدال المقاس متاح عبر واتساب',
]

export const DEFAULT_ANNOUNCEMENT_MESSAGES_EN = [
  'Cash on delivery | Alexandria delivery EGP 50, other governorates quoted on order confirmation',
  'Order quickly on WhatsApp from the product page',
  'Size exchange available via WhatsApp',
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
  const messages = parseStringList(messagesValue)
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

/** Rotation interval in ms, clamped to a sensible 2–30 seconds. */
export function announcementIntervalMs(value: string | undefined | null): number {
  const seconds = parseFloat(value || '')
  if (!Number.isFinite(seconds)) return 4000
  return Math.min(30, Math.max(2, seconds)) * 1000
}
