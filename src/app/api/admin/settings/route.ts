import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import {
  ANNOUNCEMENT_MESSAGES_AR_DEFAULT,
  ANNOUNCEMENT_MESSAGES_EN_DEFAULT,
  DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS,
  TRUST_ITEMS_DEFAULT,
  DEFAULT_WHATSAPP_ORDER_MESSAGE_AR,
  DEFAULT_WHATSAPP_ORDER_MESSAGE_EN,
} from '@/lib/site-content';

// Default settings with all fields
const defaultSettings: Record<string, { value: string; type: string }> = {
  // General
  site_name_ar: { value: 'استآر', type: 'text' },
  site_name_en: { value: 'Astar', type: 'text' },
  site_tagline_ar: { value: 'أناقة محتشمة بلمسة عصرية', type: 'text' },
  site_tagline_en: { value: 'Elegant Modest Fashion', type: 'text' },
  site_description_ar: { value: '', type: 'text' },
  site_description_en: { value: '', type: 'text' },
  site_logo: { value: '', type: 'text' },
  site_favicon: { value: '/favicon.svg', type: 'text' },
  default_language: { value: 'ar', type: 'text' },
  default_currency: { value: 'EGP', type: 'text' },
  currency_symbol: { value: 'ج.م', type: 'text' },
  currency: { value: 'ج.م', type: 'text' },
  currency_en: { value: 'EGP', type: 'text' },
  price_format: { value: '#,###.## ج.م', type: 'text' },
  timezone: { value: 'Asia/Riyadh', type: 'text' },
  
  // Winter theme
  winter_theme_enabled: { value: 'false', type: 'boolean' },
  winter_ghost_text_ar: { value: 'شتاء', type: 'text' },
  winter_ghost_text_en: { value: 'ASTAR', type: 'text' },
  winter_snow_enabled: { value: 'true', type: 'boolean' },
  winter_snow_density: { value: 'normal', type: 'text' },
  winter_glow_enabled: { value: 'true', type: 'boolean' },
  winter_glow_intensity: { value: 'medium', type: 'text' },
  winter_wordmark_enabled: { value: 'true', type: 'boolean' },
  winter_wordmark_position: { value: 'left', type: 'text' },
  winter_wordmark_style: { value: 'outline', type: 'text' },
  winter_accent_color: { value: '', type: 'text' },

  // Visual Identity
  primary_color: { value: '#C4A4A4', type: 'text' },
  secondary_color: { value: '#9B6B6B', type: 'text' },
  button_color: { value: '#C4A4A4', type: 'text' },
  background_color: { value: '#FFFBF9', type: 'text' },
  font_family: { value: 'Cairo', type: 'text' },
  font_size: { value: '16', type: 'number' },
  
  // Homepage
  hero_title_ar: { value: 'اكتشفي أناقتكِ المحتشمة', type: 'text' },
  hero_title_en: { value: 'Discover Your Modest Elegance', type: 'text' },
  hero_subtitle_ar: { value: 'تشكيلة مميزة من الملابس المحتشمة والحجابات العصرية', type: 'text' },
  hero_subtitle_en: { value: 'Curated collection of modest fashion and modern hijabs', type: 'text' },
  hero_image: { value: '', type: 'text' },
  hero_image_mobile: { value: '', type: 'text' },
  hero_button_text_ar: { value: 'تسوقي الآن', type: 'text' },
  hero_button_text_en: { value: 'Shop Now', type: 'text' },
  featured_products_count: { value: '8', type: 'number' },
  show_testimonials: { value: 'true', type: 'boolean' },
  show_newsletter: { value: 'true', type: 'boolean' },
  
  // Store
  products_per_page: { value: '12', type: 'number' },
  enable_wishlist: { value: 'true', type: 'boolean' },
  enable_compare: { value: 'true', type: 'boolean' },
  enable_reviews: { value: 'true', type: 'boolean' },
  enable_related_products: { value: 'true', type: 'boolean' },
  
  // Payment
  payment_stripe_enabled: { value: 'false', type: 'boolean' },
  payment_stripe_key: { value: '', type: 'text' },
  payment_stripe_secret: { value: '', type: 'text' },
  payment_paymob_enabled: { value: 'false', type: 'boolean' },
  payment_paymob_key: { value: '', type: 'text' },
  payment_paymob_secret: { value: '', type: 'text' },
  payment_paymob_integration_id: { value: '', type: 'text' },
  payment_paymob_iframe_id: { value: '', type: 'text' },
  payment_paymob_merchant_profile_id: { value: '', type: 'text' },
  payment_paymob_webhook_secret: { value: '', type: 'password' },
  payment_paymob_allowed_ips: { value: '[]', type: 'textarea' },
  payment_paymob_delivery_needed: { value: 'false', type: 'boolean' },
  payment_paypal_enabled: { value: 'false', type: 'boolean' },
  payment_paypal_client: { value: '', type: 'text' },
  payment_paypal_secret: { value: '', type: 'text' },
  payment_vodafonecash_enabled: { value: 'false', type: 'boolean' },
  payment_vodafonecash_number: { value: '', type: 'text' },
  payment_cod_enabled: { value: 'true', type: 'boolean' },
  payment_cod_fee: { value: '0', type: 'number' },
  
  // Shipping
  free_shipping_threshold: { value: '0', type: 'number' },
  default_shipping_cost: { value: '50', type: 'number' },
  
  // Tax
  tax_enabled: { value: 'false', type: 'boolean' },
  tax_rate: { value: '15', type: 'number' },
  tax_countries: { value: 'SA,AE,KW', type: 'text' },
  
  // Email
  smtp_host: { value: '', type: 'text' },
  smtp_port: { value: '587', type: 'text' },
  smtp_user: { value: '', type: 'text' },
  smtp_password: { value: '', type: 'text' },
  smtp_from_email: { value: '', type: 'text' },
  smtp_from_name: { value: 'Astar', type: 'text' },
  
  // Notifications
  notify_new_order: { value: 'true', type: 'boolean' },
  notify_new_user: { value: 'true', type: 'boolean' },
  notify_low_stock: { value: 'true', type: 'boolean' },
  notify_order_confirmed: { value: 'true', type: 'boolean' },
  notify_order_shipped: { value: 'true', type: 'boolean' },
  notify_order_delivered: { value: 'true', type: 'boolean' },
  
  // SEO
  seo_title: { value: 'ASTAR | أبو أنس - عبايات وملابس محتشمة في الإسكندرية', type: 'text' },
  seo_description: { value: 'عبايات وإدناء ونقاب وملابس محجبات من محل أبو أنس في الإسكندرية. الدفع عند الاستلام، التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.', type: 'text' },
  seo_keywords: { value: 'عبايات، حجاب، ملابس محتشمة', type: 'text' },
  og_image: { value: '', type: 'text' },
  
  // Security
  two_factor_enabled: { value: 'false', type: 'boolean' },
  login_attempts: { value: '5', type: 'number' },
  log_all_actions: { value: 'true', type: 'boolean' },
  
  // Performance
  cache_enabled: { value: 'true', type: 'boolean' },
  lazy_load_images: { value: 'true', type: 'boolean' },
  auto_compress_images: { value: 'true', type: 'boolean' },
  max_upload_size: { value: '5', type: 'number' },
  
  // Backup
  auto_backup: { value: 'true', type: 'boolean' },
  backup_time: { value: '02:00', type: 'text' },
  
  // Maintenance
  maintenance_mode: { value: 'false', type: 'boolean' },
  maintenance_message_ar: { value: 'الموقع تحت الصيانة، يرجى المحاولة لاحقاً', type: 'text' },
  maintenance_message_en: { value: 'Site is under maintenance, please try again later', type: 'text' },
  
  // Analytics
  google_analytics_id: { value: '', type: 'text' },
  facebook_pixel_id: { value: '', type: 'text' },
  tiktok_pixel_id: { value: '', type: 'text' },
  
  // Contact
  site_email: { value: 'astaar.hijab@gmail.com', type: 'text' },
  site_phone: { value: '+20 122 361 8815', type: 'text' },
  site_whatsapp: { value: '+201223618815', type: 'text' },
  site_address_ar: { value: 'الإسكندرية، المندرة قبلي، شارع محمد عطية', type: 'text' },
  site_address_en: { value: 'Mohamed Attia St., Mandara Qibli, Alexandria, Egypt', type: 'text' },
  working_hours_ar: { value: '', type: 'text' },
  working_hours_en: { value: '', type: 'text' },

  // Social
  social_instagram: { value: 'https://www.instagram.com/storeaboanas', type: 'text' },
  social_twitter: { value: '', type: 'text' },
  social_facebook: { value: '', type: 'text' },
  social_tiktok: { value: '', type: 'text' },
  social_snapchat: { value: '', type: 'text' },

  // Footer
  footer_about_ar: { value: 'ASTAR | أبو أنس - ملابس محتشمة من محلنا في الإسكندرية، والدفع عند الاستلام.', type: 'text' },
  footer_about_en: { value: 'ASTAR | Abu Anas - modest clothing from our Alexandria shop, cash on delivery.', type: 'text' },
  footer_logo: { value: '', type: 'text' },

  // Announcement
  announcement_text_ar: { value: 'الدفع عند الاستلام | التوصيل داخل الإسكندرية 50 جنيه، وشحن المحافظات يُحدد عند تأكيد الطلب', type: 'text' },
  announcement_text_en: { value: 'Cash on delivery | Alexandria delivery EGP 50, other governorates quoted on order confirmation', type: 'text' },
  announcement_enabled: { value: 'true', type: 'boolean' },
  announcement_messages_ar: { value: ANNOUNCEMENT_MESSAGES_AR_DEFAULT, type: 'json' },
  announcement_messages_en: { value: ANNOUNCEMENT_MESSAGES_EN_DEFAULT, type: 'json' },
  announcement_interval_seconds: { value: DEFAULT_ANNOUNCEMENT_INTERVAL_SECONDS, type: 'number' },
  trust_items: { value: TRUST_ITEMS_DEFAULT, type: 'json' },
  whatsapp_order_message_ar: { value: DEFAULT_WHATSAPP_ORDER_MESSAGE_AR, type: 'text' },
  whatsapp_order_message_en: { value: DEFAULT_WHATSAPP_ORDER_MESSAGE_EN, type: 'text' },
  
};

// GET /api/admin/settings - Get all settings
export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const settings = await db.setting.findMany();
    
    // Create a map of existing settings
    const settingsMap: Record<string, string> = {};
    settings.forEach(s => {
      settingsMap[s.key] = s.value;
    });
    
    // Merge with defaults
    const result: Record<string, { value: string; type: string }> = {};
    Object.entries(defaultSettings).forEach(([key, config]) => {
      result[key] = {
        value: settingsMap[key] ?? config.value,
        type: config.type,
      };
    });
    
    return NextResponse.json({ settings: result });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/settings - Update settings
export async function PUT(request: NextRequest) {
  const authResult = await requireAdmin(request);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const { settings } = body;
    
    if (!settings || typeof settings !== 'object') {
      return NextResponse.json(
        { error: 'Invalid settings data' },
        { status: 400 }
      );
    }
    
    // Allowlist: known setting keys only (defaults + the extra keys the
    // admin UI saves for email/SEO). Arbitrary keys were previously written
    // straight into the settings table.
    const EXTRA_KEYS = new Set([
      'bing_webmaster_verification', 'business_logo', 'business_name',
      'business_price_range', 'canonical_url', 'email_provider',
      'google_site_verification', 'og_description', 'og_title', 'og_type',
      'robots_index', 'robots_txt_custom', 'schema_org_type',
      'sendgrid_api_key', 'sendgrid_from_email', 'sendgrid_from_name',
      'seo_author', 'seo_language', 'seo_revisit_after', 'seo_robots',
      'sitemap_enabled', 'twitter_card', 'twitter_description',
      'twitter_image', 'twitter_site', 'twitter_title', 'yandex_verification',
      'whatsapp_settings',
    ]);
    for (const [key, value] of Object.entries(settings)) {
      if (!(key in defaultSettings) && !EXTRA_KEYS.has(key)) continue;
      if (String(value).length > 20000) {
        return NextResponse.json({ error: `Setting ${key} is too large` }, { status: 400 });
      }
      const type = defaultSettings[key]?.type || 'text';
      
      await db.setting.upsert({
        where: { key },
        create: { key, value: String(value), type },
        update: { value: String(value) },
      });
    }
    
    return NextResponse.json({ success: true, message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
