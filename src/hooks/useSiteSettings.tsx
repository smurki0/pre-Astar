'use client'

import * as React from 'react'
import {
  ANNOUNCEMENT_MESSAGES_AR_DEFAULT,
  ANNOUNCEMENT_MESSAGES_EN_DEFAULT,
  DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS,
  DEFAULT_ANNOUNCEMENT_MESSAGES_AR,
  DEFAULT_ANNOUNCEMENT_MESSAGES_EN,
  TRUST_ITEMS_DEFAULT,
  DEFAULT_WHATSAPP_ORDER_MESSAGE_AR,
  DEFAULT_WHATSAPP_ORDER_MESSAGE_EN,
  parseStringList,
  parseTrustItems,
} from '@/lib/site-content'

interface SiteSettings {
  // General
  site_name_ar: string
  site_name_en: string
  site_tagline_ar: string
  site_tagline_en: string
  site_description_ar: string
  site_description_en: string
  site_logo: string
  site_favicon: string
  site_email: string
  site_phone: string
  site_whatsapp: string
  site_address_ar: string
  site_address_en: string
  default_language: string
  
  // Social
  social_instagram: string
  social_twitter: string
  social_facebook: string
  social_tiktok: string
  social_snapchat: string
  
  // Shipping
  free_shipping_threshold: string
  default_shipping_cost: string
  
  // Currency
  default_currency: string
  currency_symbol: string
  currency: string
  currency_en: string
  price_format: string
  
  // Hero
  hero_title_ar: string
  hero_title_en: string
  hero_subtitle_ar: string
  hero_subtitle_en: string
  hero_image: string
  hero_image_mobile: string
  hero_button_text_ar: string
  hero_button_text_en: string
  
  // Homepage
  featured_products_count: string
  show_testimonials: string
  show_newsletter: string
  
  // Footer
  footer_about_ar: string
  footer_about_en: string
  footer_logo: string
  working_hours_ar: string
  working_hours_en: string
  
  // Announcement
  announcement_text_ar: string
  announcement_text_en: string
  announcement_enabled: string
  // Rotating announcement bar (JSON array of strings) + trust strip (JSON)
  announcement_messages_ar: string
  announcement_messages_en: string
  announcement_interval_seconds: string
  trust_items: string
  // WhatsApp product-order message template ({product} {price} {color} {size} {quantity})
  whatsapp_order_message_ar: string
  whatsapp_order_message_en: string

  // Winter theme
  winter_theme_enabled: string
  winter_ghost_text_ar: string
  winter_ghost_text_en: string
  winter_snow_enabled: string
  winter_snow_density: string
  winter_glow_enabled: string
  winter_glow_intensity: string
  winter_wordmark_enabled: string
  winter_wordmark_position: string
  winter_wordmark_style: string
  winter_accent_color: string
  
  // Visual Identity
  primary_color: string
  secondary_color: string
  button_color: string
  background_color: string
  font_family: string
  font_size: string
  
  // Store
  products_per_page: string
  enable_wishlist: string
  enable_compare: string
  enable_reviews: string
  enable_related_products: string
  
  // Payment Methods
  payment_cod_enabled: string
  payment_cod_fee: string
  payment_fawry_enabled: string
  payment_fawry_merchant_code: string
  payment_fawry_security_key: string
  payment_vodafonecash_enabled: string
  payment_vodafonecash_number: string
  payment_paymob_enabled: string
  payment_paymob_key: string
  payment_stripe_enabled: string
  payment_stripe_key: string
  payment_stripe_secret: string
  payment_paymob_secret: string
  payment_paypal_enabled: string
  payment_paypal_client: string
  payment_paypal_secret: string
  
  // Tax
  tax_enabled: string
  tax_rate: string
  
  // SEO
  seo_title: string
  seo_description: string
  seo_keywords: string
  seo_author?: string
  seo_robots?: string
  seo_revisit_after?: string
  canonical_url?: string
  schema_org_type?: string
  business_name?: string
  business_logo?: string
  // Open Graph
  og_image: string
  og_title?: string
  og_description?: string
  og_type?: string
  // Twitter
  twitter_card?: string
  twitter_site?: string
  twitter_title?: string
  twitter_description?: string
  twitter_image?: string
  // Search engine verification
  google_site_verification?: string
  bing_webmaster_verification?: string
  yandex_verification?: string
  
  // Performance
  cache_enabled: string
  lazy_load_images: string
  
  // Maintenance
  maintenance_mode: string
  maintenance_message_ar: string
  maintenance_message_en: string
  
  // Analytics
  google_analytics_id: string
  facebook_pixel_id: string
  tiktok_pixel_id: string
}

const defaultSettings: SiteSettings = {
  // General
  site_name_ar: 'أبو أنس',
  site_name_en: 'ASTAR',
  site_tagline_ar: 'أناقة محتشمة بلمسة عصرية',
  site_tagline_en: 'Elegant Modest Fashion',
  site_description_ar: '',
  site_description_en: '',
  site_logo: '',
  site_favicon: '',
  site_email: 'astaar.hijab@gmail.com',
  site_phone: '+20 122 361 8815',
  site_whatsapp: '+201223618815',
  site_address_ar: 'الإسكندرية، المندرة قبلي، شارع محمد عطية',
  site_address_en: 'Mohamed Attia St., Mandara Qibli, Alexandria, Egypt',
  default_language: 'ar',

  // Social
  social_instagram: 'https://www.instagram.com/storeaboanas',
  social_twitter: '',
  social_facebook: '',
  social_tiktok: '',
  social_snapchat: '',

  // Shipping: Alexandria delivery is EGP 50; other governorates are quoted
  // on inquiry. No free-shipping threshold is confirmed, so it stays off (0).
  free_shipping_threshold: '0',
  default_shipping_cost: '50',
  
  // Currency
  default_currency: 'EGP',
  currency_symbol: 'ج.م',
  currency: 'ج.م',
  currency_en: 'EGP',
  price_format: '#,###.## ج.م',
  
  // Hero
  hero_title_ar: 'اكتشفي أناقتكِ المحتشمة',
  hero_title_en: 'Discover Your Modest Elegance',
  hero_subtitle_ar: 'تشكيلة مميزة من الملابس المحتشمة والحجابات العصرية',
  hero_subtitle_en: 'Curated collection of modest fashion and modern hijabs',
  hero_image: '',
  hero_image_mobile: '',
  hero_button_text_ar: 'تسوقي الآن',
  hero_button_text_en: 'Shop Now',
  
  // Homepage
  featured_products_count: '8',
  show_testimonials: 'true',
  show_newsletter: 'true',
  
  // Footer
  footer_about_ar: 'ASTAR | أبو أنس - ملابس محتشمة من محلنا في الإسكندرية، والدفع عند الاستلام.',
  footer_about_en: 'ASTAR | Abu Anas - modest clothing from our Alexandria shop, cash on delivery.',
  footer_logo: '',
  // Working hours are not confirmed yet; leave empty so nothing wrong is shown.
  working_hours_ar: '',
  working_hours_en: '',

  // Announcement
  announcement_text_ar: 'الدفع عند الاستلام | التوصيل داخل الإسكندرية 50 جنيه، وشحن المحافظات يُحدد عند تأكيد الطلب',
  announcement_text_en: 'Cash on delivery | Alexandria delivery EGP 50, other governorates quoted on order confirmation',
  announcement_enabled: 'true',
  announcement_messages_ar: ANNOUNCEMENT_MESSAGES_AR_DEFAULT,
  announcement_messages_en: ANNOUNCEMENT_MESSAGES_EN_DEFAULT,
  announcement_interval_seconds: DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS,
  trust_items: TRUST_ITEMS_DEFAULT,
  whatsapp_order_message_ar: DEFAULT_WHATSAPP_ORDER_MESSAGE_AR,
  whatsapp_order_message_en: DEFAULT_WHATSAPP_ORDER_MESSAGE_EN,

  // Winter theme (off unless the admin turns it on)
  winter_theme_enabled: 'false',
  winter_ghost_text_ar: 'شتاء',
  winter_ghost_text_en: 'ASTAR',
  winter_snow_enabled: 'true',
  winter_snow_density: 'normal',
  winter_glow_enabled: 'true',
  winter_glow_intensity: 'medium',
  winter_wordmark_enabled: 'true',
  winter_wordmark_position: 'left',
  winter_wordmark_style: 'outline',
  winter_accent_color: '',

  // Visual Identity
  primary_color: '#C4A4A4',
  secondary_color: '#9B6B6B',
  button_color: '#C4A4A4',
  background_color: '#FFFBF9',
  font_family: 'Cairo',
  font_size: '16',
  
  // Store
  products_per_page: '12',
  enable_wishlist: 'true',
  enable_compare: 'true',
  enable_reviews: 'true',
  enable_related_products: 'true',
  
  // Payment Methods
  payment_cod_enabled: 'true',
  payment_cod_fee: '0',
  payment_fawry_enabled: 'false',
  payment_fawry_merchant_code: '',
  payment_fawry_security_key: '',
  payment_vodafonecash_enabled: 'false',
  payment_vodafonecash_number: '',
  payment_paymob_enabled: 'false',
  payment_paymob_key: '',
  payment_stripe_enabled: 'false',
  payment_stripe_key: '',
  payment_stripe_secret: '',
  payment_paymob_secret: '',
  payment_paypal_enabled: 'false',
  payment_paypal_client: '',
  payment_paypal_secret: '',
  
  // Tax
  tax_enabled: 'false',
  tax_rate: '15',
  
  // SEO
  seo_title: 'ASTAR | أبو أنس - عبايات وملابس محتشمة في الإسكندرية',
  seo_description: 'عبايات وإدناء ونقاب وملابس محجبات من محل أبو أنس في الإسكندرية. الدفع عند الاستلام، التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.',
  seo_keywords: 'عبايات، حجاب، ملابس محتشمة',
  og_image: '',
  
  // Performance
  cache_enabled: 'true',
  lazy_load_images: 'true',
  
  // Maintenance
  maintenance_mode: 'false',
  maintenance_message_ar: 'الموقع تحت الصيانة، يرجى المحاولة لاحقاً',
  maintenance_message_en: 'Site is under maintenance, please try again later',
  
  // Analytics
  google_analytics_id: '',
  facebook_pixel_id: '',
  tiktok_pixel_id: '',
}

interface SiteSettingsContextType {
  settings: SiteSettings
  loading: boolean
  refetch: () => Promise<void>
}

const SiteSettingsContext = React.createContext<SiteSettingsContextType>({
  settings: defaultSettings,
  loading: true,
  refetch: async () => {},
})

// Custom event for settings updates
export const SETTINGS_UPDATED_EVENT = 'estar-settings-updated'

// Id of the <style> element that carries the winter season accent colour.
const ACCENT_STYLE_ID = 'winter-accent-override'

export function dispatchSettingsUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT))
    try {
      localStorage.setItem('estar-settings-updated', Date.now().toString())
    } catch (e) {
      console.error('Error setting localStorage:', e)
    }
  }
}

// The live database still holds template values (wrong Instagram account,
// placeholder email/phone/address, a free-shipping claim that was never
// confirmed). Normalise those known-bad values on read so the storefront
// never shows them, without needing a database edit first.
function normalizeSettings(input: SiteSettings): SiteSettings {
  const s = { ...input }
  if (!s.social_instagram || s.social_instagram.includes('astar.hijab')) {
    s.social_instagram = 'https://www.instagram.com/storeaboanas'
  }
  if (!s.social_facebook || /^https?:\/\/(www\.)?facebook\.com\/?$/.test(s.social_facebook) || s.social_facebook.includes('facebook.com/estar')) {
    s.social_facebook = ''
  }
  if (!s.social_twitter || /^https?:\/\/(www\.)?(twitter|x)\.com\/?$/.test(s.social_twitter) || s.social_twitter.includes('twitter.com/estar')) {
    s.social_twitter = ''
  }
  if (!s.site_name_ar || s.site_name_ar.trim() === 'استآر') s.site_name_ar = 'استار'
  if (!s.site_name_en || s.site_name_en.trim() === 'Astar') s.site_name_en = 'ASTAR'
  if (s.seo_title && s.seo_title.includes('أزياء محتشمة عصرية')) {
    s.seo_title = 'ASTAR | أبو أنس - عبايات وملابس محتشمة في الإسكندرية'
  }
  if (s.seo_description && s.seo_description.includes('أحدث تشكيلة')) {
    s.seo_description = 'استار أبو أنس (استار حجاب) — أبو أنس لملابس المحجبات في الإسكندرية: عبايات وإدناء ونقاب وفساتين محتشمة. الدفع عند الاستلام، التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.'
  }
  // Old template footer line must not override the real brand description.
  if (!s.footer_about_ar || s.footer_about_ar.includes('وجهتك الأولى')) {
    s.footer_about_ar = 'استار أبو أنس (استار حجاب) — أبو أنس لملابس المحجبات في الإسكندرية: عبايات وإدناء ونقاب وفساتين محتشمة، والدفع عند الاستلام.'
  }
  if (!s.site_email || s.site_email.includes('estar.com')) {
    s.site_email = 'astaar.hijab@gmail.com'
  }
  const phoneDigits = (s.site_phone || '').replace(/\D/g, '')
  if (!phoneDigits || phoneDigits === '201000000000' || phoneDigits === '012236188815' || phoneDigits === '2012236188815') {
    s.site_phone = '+20 122 361 8815'
  }
  const whatsappDigits = (s.site_whatsapp || '').replace(/\D/g, '')
  if (!whatsappDigits || whatsappDigits === '201000000000' || whatsappDigits === '012236188815' || whatsappDigits === '2012236188815') {
    s.site_whatsapp = '+201223618815'
  }
  if (!s.site_address_ar || s.site_address_ar.includes('القاهرة') || s.site_address_ar.includes('الرياض')) {
    s.site_address_ar = 'الإسكندرية، المندرة قبلي، شارع محمد عطية'
  }
  if (!s.site_address_en || /cairo|riyadh/i.test(s.site_address_en)) {
    s.site_address_en = 'Mohamed Attia St., Mandara Qibli, Alexandria, Egypt'
  }
  if (/شحن مجاني|free shipping/i.test(s.announcement_text_ar || '')) {
    s.announcement_text_ar = 'الدفع عند الاستلام | التوصيل داخل الإسكندرية 50 جنيه، وشحن المحافظات يُحدد عند تأكيد الطلب'
  }
  if (/free shipping/i.test(s.announcement_text_en || '')) {
    s.announcement_text_en = 'Cash on delivery | Alexandria delivery EGP 50, other governorates quoted on order confirmation'
  }
  // No free-shipping threshold has been confirmed by the shop.
  s.free_shipping_threshold = '0'
  if (/24\/7|24 ساعة/.test(s.working_hours_ar || '')) s.working_hours_ar = ''
  if (/24\/7/.test(s.working_hours_en || '')) s.working_hours_en = ''
  // Rotating announcement bar: keep valid JSON only. If the stored list is
  // still the untouched default but the legacy single text was customised in
  // the database, keep showing that custom text first (backward compatible).
  const arMessages = parseStringList(s.announcement_messages_ar)
  if (arMessages.length === 0) {
    s.announcement_messages_ar = s.announcement_text_ar
      ? JSON.stringify([s.announcement_text_ar])
      : ANNOUNCEMENT_MESSAGES_AR_DEFAULT
  } else if (
    JSON.stringify(arMessages) === ANNOUNCEMENT_MESSAGES_AR_DEFAULT &&
    s.announcement_text_ar &&
    s.announcement_text_ar !== DEFAULT_ANNOUNCEMENT_MESSAGES_AR[0]
  ) {
    s.announcement_messages_ar = JSON.stringify([s.announcement_text_ar, ...arMessages.slice(1)])
  }
  const enMessages = parseStringList(s.announcement_messages_en)
  if (enMessages.length === 0) {
    s.announcement_messages_en = s.announcement_text_en
      ? JSON.stringify([s.announcement_text_en])
      : ANNOUNCEMENT_MESSAGES_EN_DEFAULT
  } else if (
    JSON.stringify(enMessages) === ANNOUNCEMENT_MESSAGES_EN_DEFAULT &&
    s.announcement_text_en &&
    s.announcement_text_en !== DEFAULT_ANNOUNCEMENT_MESSAGES_EN[0]
  ) {
    s.announcement_messages_en = JSON.stringify([s.announcement_text_en, ...enMessages.slice(1)])
  }
  const interval = parseFloat(s.announcement_interval_seconds || '')
  if (!Number.isFinite(interval) || interval < 2 || interval > 30) {
    s.announcement_interval_seconds = DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS
  }
  s.trust_items = JSON.stringify(parseTrustItems(s.trust_items))
  if (s.site_name_ar === 'استآر') s.site_name_ar = 'أبو أنس'
  if (s.site_name_en === 'Astar') s.site_name_en = 'ASTAR'
  return s
}

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<SiteSettings>(defaultSettings)
  const [loading, setLoading] = React.useState(true)

  const fetchSettings = React.useCallback(async () => {
    try {
      const response = await fetch('/api/settings')
      if (response.ok) {
        const data = await response.json()
        setSettings(normalizeSettings({ ...defaultSettings, ...data.settings }))
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  // Winter season theme: flag the document so globals.css can switch the
  // palette. Skipped on the admin dashboard. A data attribute is used because
  // next-themes rewrites the class list when the light/dark theme changes.
  React.useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const isAdmin =
      new URLSearchParams(window.location.search).get('view') === 'admin'
    const on = settings.winter_theme_enabled === 'true' && !isAdmin

    if (on) {
      root.setAttribute('data-winter', 'true')
    } else {
      root.removeAttribute('data-winter')
    }

    // Background glow: on/off and strength, read by globals.css.
    if (on && settings.winter_glow_enabled !== 'false') {
      root.setAttribute('data-winter-glow', settings.winter_glow_intensity || 'medium')
    } else {
      root.removeAttribute('data-winter-glow')
    }

    // Season accent colour. It is written into its own stylesheet rule, not as
    // an inline style on <html>. The visual identity provider keeps the store
    // colours as inline styles on <html>; writing inline here (or removing the
    // properties) would wipe those colours when the winter theme is turned off.
    // A rule with !important wins over the normal inline values and leaves them
    // untouched.
    const accent = (settings.winter_accent_color || '').trim()
    let accentStyle = document.getElementById(ACCENT_STYLE_ID) as HTMLStyleElement | null

    if (on && /^#[0-9a-f]{6}$/i.test(accent)) {
      if (!accentStyle) {
        accentStyle = document.createElement('style')
        accentStyle.id = ACCENT_STYLE_ID
        document.head.appendChild(accentStyle)
      }
      // Light mode only: in dark mode the burgundy/gold evening palette
      // must win over the admin winter accent colour.
      accentStyle.textContent = `html[data-winter="true"]:not(.dark) {\n  --primary: ${accent} !important;\n  --ring: ${accent} !important;\n  --accent: ${accent} !important;\n  --sidebar-primary: ${accent} !important;\n  --sidebar-ring: ${accent} !important;\n}`
    } else if (accentStyle) {
      accentStyle.remove()
    }
  }, [
    settings.winter_theme_enabled,
    settings.winter_glow_enabled,
    settings.winter_glow_intensity,
    settings.winter_accent_color,
  ])

  React.useEffect(() => {
    fetchSettings()

    const handleSettingsUpdate = () => {
      fetchSettings()
    }

    window.addEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdate)

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'estar-settings-updated') {
        fetchSettings()
      }
    }
    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdate)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [fetchSettings])

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, refetch: fetchSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  )
}

export function useSiteSettings() {
  const context = React.useContext(SiteSettingsContext)
  if (!context) {
    throw new Error('useSiteSettings must be used within a SiteSettingsProvider')
  }
  return context
}

export default useSiteSettings
