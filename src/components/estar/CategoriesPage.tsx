'use client'

import * as React from 'react'
import { SmartImage } from './SmartImage'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, ChevronLeft, ChevronRight, LayoutGrid, RefreshCw, ShoppingBag, Snowflake } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useLanguage } from '@/lib/i18n'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { cn } from '@/lib/utils'
import { csrfFetch } from '@/lib/csrf-fetch'

interface Category {
  id: string
  nameEn: string
  nameAr: string
  slug: string
  image: string | null
  descriptionEn: string | null
  descriptionAr: string | null
  _count?: {
    products: number
  }
}

export function CategoriesPage() {
  const { language, dir } = useLanguage()
  const { settings } = useSiteSettings()
  const reduceMotion = useReducedMotion()
  const isAr = language === 'ar'
  const winter = settings.winter_theme_enabled === 'true'

  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState(false)
  const [reloadKey, setReloadKey] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false
    const fetchCategories = async () => {
      setLoading(true)
      setError(false)
      try {
        const response = await csrfFetch('/api/categories')
        if (!response.ok) throw new Error('Failed to fetch categories')
        const data = await response.json()
        if (cancelled) return
        // Only categories that actually have products are worth browsing.
        const stocked = (Array.isArray(data) ? data : []).filter(
          (c: Category) => (c._count?.products ?? 0) > 0,
        )
        setCategories(stocked)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchCategories()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      {/* Page header */}
      <section
        className={cn(
          'relative overflow-hidden py-12 md:py-16',
          winter
            ? 'bg-gradient-to-b from-sky-100 via-sky-50 to-background dark:from-sky-950/50 dark:via-sky-950/20'
            : 'bg-gradient-to-b from-[#e3c8c8]/50 via-[#f6ecec] to-background dark:from-[#8a5a5a]/20 dark:via-[#8a5a5a]/10',
        )}
      >
        {winter && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-4 flex justify-between px-6 text-sky-300/70 dark:text-sky-700/70"
          >
            <Snowflake className={cn('h-5 w-5', !reduceMotion && 'animate-pulse')} />
            <Snowflake className={cn('mt-3 h-4 w-4', !reduceMotion && 'animate-pulse')} />
            <Snowflake className={cn('h-6 w-6', !reduceMotion && 'animate-pulse')} />
          </div>
        )}
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <span
              className={cn(
                'mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ring-4',
                winter
                  ? 'bg-sky-100 text-sky-700 ring-sky-100/60 dark:bg-sky-900/40 dark:text-sky-300 dark:ring-sky-900/30'
                  : 'bg-[#8a5a5a]/10 text-[#8a5a5a] ring-[#b98a8a]/15',
              )}
            >
              {winter ? <Snowflake className="h-7 w-7" /> : <LayoutGrid className="h-7 w-7" />}
            </span>
            <h1 className="text-3xl font-serif font-bold text-foreground sm:text-4xl">
              {isAr ? 'تصنيفات ملابس المحجبات' : 'Categories'}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              {isAr
                ? 'تصفحي العبايات والإدناء والنقاب والبالطو الشتوي من استار أبو أنس في الإسكندرية، والدفع عند الاستلام والتوصيل داخل الإسكندرية 50 جنيهًا.'
                : 'Browse abayas, ednaa, niqab and modest dresses from ASTAR Abu Anas in Alexandria, with cash on delivery.'}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-16 pt-8 md:pb-20">
        {loading ? (
          <div
            className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
            aria-busy="true"
            aria-label={isAr ? 'جاري تحميل التصنيفات' : 'Loading categories'}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-border/60 bg-card">
                <Skeleton className="aspect-[3/4] w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md py-16 text-center" role="alert">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="h-10 w-10 text-destructive" aria-hidden />
            </div>
            <h2 className="mb-2 text-xl font-semibold text-foreground">
              {isAr ? 'حصلت مشكلة في تحميل التصنيفات' : 'Could not load categories'}
            </h2>
            <p className="mb-6 text-muted-foreground">
              {isAr
                ? 'تأكدي من الاتصال بالإنترنت وحاولي مرة أخرى.'
                : 'Check your connection and try again.'}
            </p>
            <Button
              type="button"
              size="lg"
              onClick={() => setReloadKey((k) => k + 1)}
              className={cn(
                'min-h-12 rounded-xl',
                winter
                  ? 'bg-sky-700 text-white hover:bg-sky-800'
                  : 'bg-gradient-to-l from-[#8a5a5a] to-[#b98a8a] text-white hover:opacity-95',
              )}
            >
              <RefreshCw className="me-2 h-4 w-4" aria-hidden />
              {isAr ? 'حاولي مرة أخرى' : 'Try again'}
            </Button>
          </div>
        ) : categories.length === 0 ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <div
              className={cn(
                'mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full',
                winter ? 'bg-sky-100 dark:bg-sky-900/40' : 'bg-[#8a5a5a]/10',
              )}
            >
              <LayoutGrid
                className={cn('h-10 w-10', winter ? 'text-sky-600 dark:text-sky-300' : 'text-[#8a5a5a]')}
                aria-hidden
              />
            </div>
            <h2 className="mb-2 text-xl font-semibold text-foreground">
              {isAr ? 'لا توجد تصنيفات متاحة حاليًا' : 'No categories available yet'}
            </h2>
            <p className="mb-6 text-muted-foreground">
              {isAr
                ? 'تصفحي كل المنتجات في المتجر بدلًا من ذلك.'
                : 'Browse all products in the shop instead.'}
            </p>
            <Button
              asChild
              size="lg"
              className={cn(
                'min-h-12 rounded-xl',
                winter
                  ? 'bg-sky-700 text-white hover:bg-sky-800'
                  : 'bg-gradient-to-l from-[#8a5a5a] to-[#b98a8a] text-white hover:opacity-95',
              )}
            >
              <Link href="/?view=shop">
                <ShoppingBag className="me-2 h-4 w-4" aria-hidden />
                {isAr ? 'تسوقي كل المنتجات' : 'Shop all products'}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((category, index) => (
              <div
                key={category.id}
                className={cn(
                  categories.length % 2 === 1 && index === categories.length - 1 && 'col-span-2 md:col-span-1',
                )}
              >
              <CategoryCard
                key={category.id}
                category={category}
                index={index}
                isAr={isAr}
                winter={winter}
                reduceMotion={!!reduceMotion}
              />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function CategoryCard({
  category,
  index,
  isAr,
  winter,
  reduceMotion,
}: {
  category: Category
  index: number
  isAr: boolean
  winter: boolean
  reduceMotion: boolean
}) {
  const [imageError, setImageError] = React.useState(false)
  const name = isAr ? category.nameAr || category.nameEn : category.nameEn || category.nameAr
  const description =
    category.slug.toLowerCase() === 'niqab'
      ? isAr
        ? 'نقابات بخامات مريحة وتصاميم عملية للاستخدام اليومي'
        : 'Comfortable niqabs in practical everyday designs'
      : isAr
        ? category.descriptionAr
        : category.descriptionEn
  const count = category._count?.products ?? 0
  const showImage = Boolean(category.image) && !imageError

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.05, ease: 'easeOut' }}
    >
      <Link
        href={`/?view=shop&category=${encodeURIComponent(category.slug.toLowerCase())}`}
        aria-label={
          isAr ? `تصفحي منتجات ${name}، ${count} منتج` : `Browse ${name}, ${count} products`
        }
        className={cn(
          'group block h-full overflow-hidden rounded-2xl border bg-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.99]',
          winter
            ? 'border-sky-200/70 hover:border-sky-300 focus-visible:ring-sky-400 dark:border-sky-900/60'
            : 'border-[#b98a8a]/25 hover:border-[#b98a8a]/60 focus-visible:ring-[#b98a8a]',
        )}
      >
        <div className="relative aspect-[3/4] overflow-hidden bg-muted">
          {showImage ? (
            <SmartImage
              src={category.image as string}
              alt={name}
              fill
              // First row (2 mobile / 4 desktop) eager, the rest lazy.
              priority={index < 4}
              fetchPriority={index < 4 ? 'high' : undefined}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              aria-hidden
              className={cn(
                'flex h-full w-full items-center justify-center',
                winter
                  ? 'bg-gradient-to-br from-[#123a5f] via-[#2e6ea6] to-sky-300'
                  : 'bg-gradient-to-br from-[#8a5a5a] via-[#b98a8a] to-[#e3c8c8]',
              )}
            >
              {winter ? (
                <Snowflake className="h-12 w-12 text-white/80" />
              ) : (
                <LayoutGrid className="h-12 w-12 text-white/80" />
              )}
            </div>
          )}
        </div>
        <div className="flex items-start justify-between gap-2 p-4">
          <div className="min-w-0">
            <h2 className="line-clamp-2 font-semibold leading-snug text-foreground">{name}</h2>
            {description && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{description}</p>
            )}
            <p
              className={cn(
                'mt-2 text-sm font-medium',
                winter ? 'text-sky-700 dark:text-sky-300' : 'text-[#8a5a5a] dark:text-[#d8a7a7]',
              )}
            >
              {isAr ? `${count} منتج` : `${count} ${count === 1 ? 'product' : 'products'}`}
            </p>
          </div>
          <span
            aria-hidden
            className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
              winter
                ? 'bg-sky-100 text-sky-700 group-hover:bg-sky-200 dark:bg-sky-900/40 dark:text-sky-300'
                : 'bg-[#8a5a5a]/10 text-[#8a5a5a] group-hover:bg-[#8a5a5a]/20 dark:text-[#d8a7a7]',
            )}
          >
            {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        </div>
      </Link>
    </motion.div>
  )
}
