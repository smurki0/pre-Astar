'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  BadgeCheck,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { parseTrustItems, type TrustIconName } from '@/lib/site-content'

const TRUST_ICONS: Record<TrustIconName, LucideIcon> = {
  ShieldCheck,
  Truck,
  MapPin,
  MessageCircle,
  RefreshCcw,
  Sparkles,
  Clock,
  Phone,
  BadgeCheck,
  Heart,
}

/**
 * Trust strip under the hero: elegant cards with soft icon circles,
 * driven by the admin-editable `trust_items` setting.
 */
export function TrustStrip({ value }: { value?: string }) {
  const { language, dir } = useLanguage()
  const reduceMotion = useReducedMotion()
  const items = React.useMemo(() => parseTrustItems(value), [value])

  if (items.length === 0) return null

  return (
    <section
      className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/50 via-background to-background"
      dir={dir}
      aria-label={language === 'ar' ? 'مميزات المتجر' : 'Store benefits'}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-primary/50 to-transparent"
      />
      <div className="container relative mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {items.map((item, i) => {
            const Icon = TRUST_ICONS[item.icon] ?? Sparkles
            const title = language === 'ar' ? item.title_ar || item.title_en : item.title_en || item.title_ar
            const desc = language === 'ar' ? item.desc_ar || item.desc_en : item.desc_en || item.desc_ar
            return (
              <motion.div
                key={`${item.icon}-${title}-${i}`}
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="group flex items-center gap-4 rounded-2xl border border-border/70 bg-card/80 px-5 py-4 shadow-[0_2px_14px_rgba(155,107,107,0.07)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_10px_28px_rgba(155,107,107,0.14)]"
              >
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-secondary text-accent-foreground ring-1 ring-primary/25 transition-transform duration-300 group-hover:scale-105">
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.65),transparent_60%)]"
                  />
                  <Icon className="relative h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-snug text-foreground sm:text-[15px]">
                    {title}
                  </span>
                  {desc && (
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {desc}
                    </span>
                  )}
                </span>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
