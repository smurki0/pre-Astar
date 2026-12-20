'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ShieldCheck,
  Truck,
  MapPin,
  RefreshCcw,
  Snowflake,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface AuthBenefit {
  icon: LucideIcon
  titleAr: string
  descAr: string
  titleEn: string
  descEn: string
}

/** Truthful shop benefits only — no ratings/reviews claims. */
export const AUTH_BENEFITS: AuthBenefit[] = [
  {
    icon: ShieldCheck,
    titleAr: 'الدفع عند الاستلام',
    descAr: 'من غير دفع مقدم',
    titleEn: 'Cash on delivery',
    descEn: 'No upfront payment',
  },
  {
    icon: Truck,
    titleAr: 'توصيل الإسكندرية 50 جنيه',
    descAr: 'داخل المدينة',
    titleEn: 'Alexandria delivery EGP 50',
    descEn: 'Within the city',
  },
  {
    icon: MapPin,
    titleAr: 'شحن كل المحافظات',
    descAr: 'السعر يُؤكد قبل التنفيذ',
    titleEn: 'Shipping across Egypt',
    descEn: 'Quoted before dispatch',
  },
  {
    icon: RefreshCcw,
    titleAr: 'إرجاع واستبدال خلال 14 يومًا',
    descAr: 'من تاريخ الشراء عبر واتساب',
    titleEn: '14-day returns & exchanges',
    descEn: 'From purchase date via WhatsApp',
  },
]

/**
 * Soft floating decoration: rose blobs + sparkles normally, drifting
 * snowflakes in the winter theme. Purely decorative, slow and subtle,
 * fully static under prefers-reduced-motion.
 */
export function AuthDecor({
  winter,
  winterSnow = true,
  className,
}: {
  winter: boolean
  winterSnow?: boolean
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  const float = (delay: number, distance = 10) =>
    reduceMotion
      ? undefined
      : {
          animate: { y: [0, -distance, 0], rotate: [0, 6, 0] },
          transition: { duration: 7, delay, repeat: Infinity, ease: 'easeInOut' as const },
        }

  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {/* Soft colour blobs */}
      <div
        className={cn(
          'absolute -top-16 -start-16 h-48 w-48 rounded-full blur-3xl',
          winter ? 'bg-sky-300/30 dark:bg-sky-500/10' : 'bg-[#e3c8c8]/50 dark:bg-[#8a5a5a]/15',
        )}
      />
      <div
        className={cn(
          'absolute -bottom-20 -end-10 h-56 w-56 rounded-full blur-3xl',
          winter ? 'bg-[#2e6ea6]/20 dark:bg-sky-700/10' : 'bg-[#b98a8a]/25 dark:bg-[#b98a8a]/10',
        )}
      />
      {/* Dotted pattern corner */}
      <div
        className={cn(
          'absolute end-4 top-4 h-20 w-20 opacity-40 [background-image:radial-gradient(currentColor_1.5px,transparent_1.5px)] [background-size:12px_12px]',
          winter ? 'text-sky-400' : 'text-[#b98a8a]',
        )}
      />
      {winter ? (
        winterSnow && (
          <>
            <motion.span className="absolute start-[12%] top-6 text-sky-300/80 dark:text-sky-600/60" {...float(0, 12)}>
              <Snowflake className="h-6 w-6" />
            </motion.span>
            <motion.span className="absolute end-[18%] top-14 text-sky-200/90 dark:text-sky-700/60" {...float(1.4, 9)}>
              <Snowflake className="h-4 w-4" />
            </motion.span>
            <motion.span className="absolute bottom-10 start-[22%] text-sky-300/60 dark:text-sky-700/50" {...float(2.2, 8)}>
              <Snowflake className="h-5 w-5" />
            </motion.span>
            <motion.span className="absolute bottom-16 end-[10%] text-sky-200/70 dark:text-sky-600/50" {...float(0.7, 11)}>
              <Snowflake className="h-7 w-7" />
            </motion.span>
          </>
        )
      ) : (
        <>
          <motion.span className="absolute start-[12%] top-8 text-[#b98a8a]/70" {...float(0, 10)}>
            <Sparkles className="h-5 w-5" />
          </motion.span>
          <motion.span className="absolute end-[16%] top-16 text-[#e3c8c8]" {...float(1.6, 8)}>
            <Sparkles className="h-4 w-4" />
          </motion.span>
          <motion.span className="absolute bottom-12 start-[20%] text-[#b98a8a]/50" {...float(2.4, 7)}>
            <Sparkles className="h-4 w-4" />
          </motion.span>
        </>
      )}
    </div>
  )
}

/** Benefit mini-cards with staggered entrance + gentle hover lift. */
export function AuthBenefitCards({
  winter,
  language = 'ar',
  compact = false,
  className,
}: {
  winter: boolean
  language?: 'ar' | 'en'
  compact?: boolean
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  return (
    <ul className={cn('grid grid-cols-2 gap-2.5', className)}>
      {AUTH_BENEFITS.map((benefit, i) => {
        const Icon = benefit.icon
        return (
          <motion.li
            key={benefit.titleEn}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.35, ease: 'easeOut' }}
            whileHover={reduceMotion ? undefined : { y: -3 }}
            className={cn(
              'flex items-start gap-2.5 rounded-2xl border bg-background/70 p-3 shadow-sm backdrop-blur-sm transition-shadow hover:shadow-md',
              winter
                ? 'border-sky-200/70 dark:border-sky-900/60'
                : 'border-[#b98a8a]/25 dark:border-[#8a5a5a]/30',
            )}
          >
            <span
              className={cn(
                'flex shrink-0 items-center justify-center rounded-full',
                compact ? 'h-8 w-8' : 'h-9 w-9',
                winter
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
                  : 'bg-[#8a5a5a]/10 text-[#8a5a5a] dark:text-[#e3c8c8]',
              )}
            >
              <Icon className={compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className={cn('block font-semibold leading-snug', compact ? 'text-xs' : 'text-[13px]')}>
                {language === 'ar' ? benefit.titleAr : benefit.titleEn}
              </span>
              <span className={cn('block text-muted-foreground', compact ? 'text-[11px]' : 'text-xs')}>
                {language === 'ar' ? benefit.descAr : benefit.descEn}
              </span>
            </span>
          </motion.li>
        )
      })}
    </ul>
  )
}

/**
 * Desktop brand showcase panel for the auth page: gradient, brand story,
 * benefit cards. Hidden on mobile (the page shows a compact band instead).
 */
export function AuthShowcasePanel({
  winter,
  winterSnow = true,
}: {
  winter: boolean
  winterSnow?: boolean
}) {
  const reduceMotion = useReducedMotion()
  return (
    <aside
      className={cn(
        'relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10',
        winter
          ? 'bg-gradient-to-b from-[#123a5f] via-[#1d4e79] to-[#2e6ea6] text-white'
          : 'bg-gradient-to-b from-[#6d4444] via-[#8a5a5a] to-[#b98a8a] text-white',
      )}
    >
      <AuthDecor winter={winter} winterSnow={winterSnow} />
      {/* Animated sheen sweeping the panel */}
      {!reduceMotion && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-l from-transparent via-white/10 to-transparent"
          initial={{ x: '-160%' }}
          animate={{ x: '420%' }}
          transition={{ duration: 5.5, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }}
        />
      )}
      <div className="relative">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <p className="font-serif text-3xl font-semibold tracking-tight">
            ASTAR <span className="text-white/70">| أبو أنس</span>
          </p>
          <h2 className="mt-4 text-2xl font-bold leading-relaxed">
            عبايات وملابس محتشمة
            <br />
            من محلنا في الإسكندرية لباب بيتك
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/85">
            اعملي حسابك عشان تطلبي بسرعة، تتابعي طلباتك، وتحفظي مقاساتك
            وعناوينك لطلبات جاية أسهل.
          </p>
        </motion.div>
      </div>
      <div className="relative mt-10 [&_li]:border-white/25 [&_li]:bg-white/10 [&_li]:text-white [&_li_span]:!text-white [&_.text-muted-foreground]:!text-white/75">
        <AuthBenefitCards winter={winter} />
      </div>
    </aside>
  )
}

/** Compact mobile header band with floating decoration + benefit chips. */
export function AuthMobileBand({
  winter,
  winterSnow = true,
}: {
  winter: boolean
  winterSnow?: boolean
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden px-6 pb-5 pt-7 text-center text-white lg:hidden',
        winter
          ? 'bg-gradient-to-l from-[#123a5f] via-[#2e6ea6] to-sky-400'
          : 'bg-gradient-to-l from-[#8a5a5a] via-[#b98a8a] to-[#d9b8b8]',
      )}
    >
      <AuthDecor winter={winter} winterSnow={winterSnow} />
      <div className="relative">
        <p className="font-serif text-2xl font-semibold tracking-tight">
          ASTAR <span className="text-white/75">| أبو أنس</span>
        </p>
        <p className="mt-1 text-sm text-white/90">ملابس محتشمة من الإسكندرية لباب بيتك</p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {AUTH_BENEFITS.slice(0, 3).map((benefit) => {
            const Icon = benefit.icon
            return (
              <span
                key={benefit.titleEn}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {benefit.titleAr}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
