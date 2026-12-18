'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Mail, MapPin, MessageCircle, Moon, Sparkles, Truck, Wallet } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { useSiteSettings } from '@/hooks/useSiteSettings'

/**
 * Brand + services section on the homepage, below featured products and
 * categories so it never crowds the shopping path. Built only from theme
 * variables (card / primary / secondary / accent), so it follows the light,
 * evening (dark) and winter themes automatically; the faint crescent and
 * sparkles sit in the card background only, never over text or products.
 * Copy states confirmed facts only: COD, Alexandria delivery EGP 50, other
 * governorates confirmed on order, real phone/email/Instagram.
 */
export function BrandServicesSection({
  navigateTo,
}: {
  navigateTo: (view: 'shop' | 'about' | 'contact', params?: Record<string, string>) => void
}) {
  const { language, dir } = useLanguage()
  const { settings } = useSiteSettings()
  const reduceMotion = useReducedMotion()
  const isAr = language === 'ar'

  const whatsapp = (settings.site_whatsapp || '+201223618815').replace(/[^\d]/g, '')
  const email = settings.site_email || 'astaar.hijab@gmail.com'

  const products = isAr
    ? ['عبايات', 'إدناء', 'نقاب', 'فساتين محتشمة', 'طرح وحجاب']
    : ['Abayas', 'Ednaa', 'Niqab', 'Modest dresses', 'Hijabs']

  const services = [
    {
      icon: Wallet,
      titleAr: 'الدفع عند الاستلام',
      titleEn: 'Cash on delivery',
      descAr: 'بتدفعي لما طلبك يوصلك، من غير أي دفع مقدم.',
      descEn: 'You pay when your order arrives — no advance payment.',
    },
    {
      icon: Truck,
      titleAr: 'توصيل وشحن داخل مصر',
      titleEn: 'Delivery across Egypt',
      descAr: 'التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات يُؤكد معكِ عند تأكيد الطلب.',
      descEn: 'Alexandria delivery is EGP 50; other governorates are confirmed when you order.',
    },
    {
      icon: MessageCircle,
      titleAr: 'طلب سريع على واتساب',
      titleEn: 'Fast WhatsApp ordering',
      descAr: 'اسألي عن المقاس واللون أو اطلبي مباشرة على واتساب.',
      descEn: 'Ask about sizes and colours, or order directly on WhatsApp.',
      href: `https://wa.me/${whatsapp}`,
    },
    {
      icon: MapPin,
      titleAr: 'محل حقيقي في الإسكندرية',
      titleEn: 'A real Alexandria shop',
      descAr: 'محل أبو أنس في المندرة قبلي، شارع محمد عطية، والقطع من مخزون المحل.',
      descEn: 'The Abu Anas shop in Mandara Qibli, Mohamed Attia St. — pieces from our own stock.',
    },
  ]

  return (
    <section className="relative py-10 sm:py-14" dir={dir} aria-label={isAr ? 'عن استار أبو أنس وخدماتنا' : 'About ASTAR Abu Anas and our services'}>
      <div className="container mx-auto px-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-b from-secondary/60 via-card to-card px-5 py-8 shadow-[0_10px_36px_rgba(0,0,0,0.06)] sm:px-8 sm:py-10"
        >
          {/* Background-only ornaments, clipped inside the card */}
          <Moon aria-hidden className="pointer-events-none absolute -top-6 end-6 h-28 w-28 rotate-12 text-primary/10" />
          <Sparkles aria-hidden className="pointer-events-none absolute bottom-8 start-6 h-14 w-14 text-primary/10" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-primary/60 to-transparent" />

          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-background/60 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              {isAr ? 'استار حجاب · ASTAR Hijab' : 'ASTAR Hijab · استار حجاب'}
            </span>
            <h2 className="mt-4 font-serif text-2xl font-bold leading-snug text-foreground sm:text-3xl">
              {isAr ? 'استار | أبو أنس لملابس المحجبات' : 'ASTAR | Abu Anas for Modest Clothing'}
            </h2>
            <div aria-hidden className="mx-auto mt-4 flex items-center justify-center gap-2">
              <span className="h-px w-10 bg-primary/50" />
              <span className="h-1.5 w-1.5 rotate-45 bg-primary/70" />
              <span className="h-px w-10 bg-primary/50" />
            </div>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {isAr
                ? 'استار أبو أنس هو متجركِ الإلكتروني من محل أبو أنس لملابس المحجبات في الإسكندرية: عبايات وإدناء ونقاب وفساتين محتشمة بجودة تناسبك كل يوم، من مخزون محلنا الحقيقي في المندرة قبلي، وبنوصل لعميلاتنا في مصر كلها بالدفع عند الاستلام.'
                : 'ASTAR Abu Anas is your online store from the Abu Anas modest-clothing shop in Alexandria: abayas, ednaa, niqab and modest dresses for every day, from our real shop stock in Mandara Qibli, delivered across Egypt with cash on delivery.'}
            </p>

            <ul className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label={isAr ? 'منتجاتنا' : 'Our products'}>
              {products.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => navigateTo('shop')}
                    className="rounded-full border border-border bg-background/70 px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {services.map((s, i) => {
              const inner = (
                <>
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-secondary text-accent-foreground ring-1 ring-primary/25">
                    <s.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-snug text-foreground sm:text-[15px]">
                      {isAr ? s.titleAr : s.titleEn}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {isAr ? s.descAr : s.descEn}
                    </span>
                  </span>
                </>
              )
              const cls =
                'flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card/80 px-4 py-3.5 text-start shadow-[0_2px_14px_rgba(0,0,0,0.04)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40'
              return (
                <motion.div
                  key={s.titleEn}
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                >
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className={cls}>
                      {inner}
                    </a>
                  ) : (
                    <div className={cls}>{inner}</div>
                  )}
                </motion.div>
              )
            })}
          </div>

          <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-transform duration-300 hover:-translate-y-0.5"
            >
              {isAr ? 'تسوقي من استار أبو أنس' : 'Shop ASTAR Abu Anas'}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="rounded-full border border-primary/40 px-6 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              {isAr ? 'تعرفي على أبو أنس لملابس المحجبات' : 'Meet Abu Anas Modest Clothing'}
            </button>
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <Mail className="h-4 w-4" aria-hidden />
              <span dir="ltr">{email}</span>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
