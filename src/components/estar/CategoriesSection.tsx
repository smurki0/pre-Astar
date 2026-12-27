'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SmartImage } from './SmartImage';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Moon, Sparkle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { csrfFetch } from '@/lib/csrf-fetch';

interface Category {
  id: string;
  nameEn: string;
  nameAr: string;
  slug: string;
  image: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  _count?: { products: number };
}

interface CategoriesSectionProps {
  title?: string;
  titleAr?: string;
  limit?: number;
}

/**
 * Evolved swipeable categories strip.
 * Smoothness first: native scroll-snap does the scrolling (momentum included),
 * JS only writes transform/opacity via a rAF-throttled passive scroll handler.
 */
export function CategoriesSection({
  title = 'Shop by Category',
  titleAr = 'تسوقي حسب الفئة',
  limit = 24,
}: CategoriesSectionProps) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const rafRef = useRef(0);
  const dragRef = useRef<{ startX: number; startScroll: number; moved: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await csrfFetch('/api/categories');
        if (!response.ok) throw new Error('Failed to fetch categories');
        const data = await response.json();
        // Active categories show even before products are added, so a
        // category created in admin appears immediately (count 0 shown).
        const visible = Array.isArray(data) ? data : [];
        if (!cancelled) setCategories(visible.slice(0, limit));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [limit]);

  const updateFromScroll = useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const max = strip.scrollWidth - strip.clientWidth;
    setProgress(max > 0 ? Math.min(1, Math.abs(strip.scrollLeft) / max) : 0);
    const center = strip.getBoundingClientRect().left + strip.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dist = rect.left + rect.width / 2 - center;
      // Parallax + emphasis, transform/opacity only.
      const ratio = Math.max(-1, Math.min(1, dist / strip.clientWidth));
      el.style.setProperty('--cat-parallax', `${(-ratio * 14).toFixed(1)}px`);
      const closeness = 1 - Math.min(1, Math.abs(dist) / (rect.width * 1.1));
      el.style.setProperty('--cat-scale', (0.94 + closeness * 0.06).toFixed(3));
      el.style.setProperty('--cat-opacity', (0.72 + closeness * 0.28).toFixed(3));
      if (Math.abs(dist) < bestDist) { bestDist = Math.abs(dist); best = i; }
    });
    setActive((prev) => (prev === best ? prev : best));
  }, []);

  const onScroll = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      updateFromScroll();
    });
  }, [updateFromScroll]);

  useEffect(() => {
    if (!loading && categories.length) updateFromScroll();
  }, [loading, categories.length, updateFromScroll]);

  const scrollByCard = (dir: 1 | -1) => {
    const strip = stripRef.current;
    const card = cardRefs.current[0];
    if (!strip || !card) return;
    const step = card.getBoundingClientRect().width + 16;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({ left: dir * step * (isAr ? -1 : 1), behavior: reduced ? 'auto' : 'smooth' });
  };

  // Mouse drag for desktop (touch uses native scrolling).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const strip = stripRef.current;
    if (!strip) return;
    dragRef.current = { startX: e.clientX, startScroll: strip.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const strip = stripRef.current;
    if (!drag || !strip) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) strip.scrollLeft = drag.startScroll - dx;
  };
  const endDrag = () => { window.setTimeout(() => { dragRef.current = null; }, 0); };

  if (error || (!loading && categories.length === 0)) return null;

  const count = loading ? Math.min(limit, 5) : categories.length;

  return (
    <section className="relative overflow-hidden bg-muted/30 py-12 md:py-16" aria-label={isAr ? titleAr : title}>
      <div className="container mx-auto px-4 md:px-8">
        <div className="mb-8 flex items-end justify-between gap-4 md:mb-10">
          <div>
            <h2 className="font-arabic text-2xl font-bold text-foreground md:text-3xl" dir={isAr ? 'rtl' : 'ltr'}>
              {isAr ? titleAr : title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground md:text-base" dir={isAr ? 'ltr' : 'rtl'}>
              {isAr ? title : titleAr}
            </p>
          </div>
          <div className="hidden shrink-0 gap-2 md:flex" aria-hidden={loading}>
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label={isAr ? 'الفئات السابقة' : 'Previous categories'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/30 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {isAr ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label={isAr ? 'الفئات التالية' : 'Next categories'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/30 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {isAr ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <div
        ref={stripRef}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        dir={isAr ? 'rtl' : 'ltr'}
        className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-[16vw] pb-2 pt-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] sm:px-[8vw] md:cursor-grab md:active:cursor-grabbing lg:px-[6vw] [&::-webkit-scrollbar]:hidden"
        role="list"
        aria-label={isAr ? 'قائمة الفئات، اسحبي للتصفح' : 'Categories, swipe to browse'}
      >
        {loading
          ? Array.from({ length: count }).map((_, i) => (
              <div key={i} className="w-[68vw] max-w-[280px] shrink-0 snap-center sm:w-[240px] lg:w-[260px]">
                <Skeleton className="aspect-[3/4] w-full rounded-3xl" />
              </div>
            ))
          : categories.map((category, index) => (
              <CategoryCard
                key={category.id}
                ref={(el) => { cardRefs.current[index] = el; }}
                category={category}
                isActive={index === active}
                onNavigateGuard={() => Boolean(dragRef.current?.moved)}
              />
            ))}
      </div>

      {!loading && categories.length > 1 && (
        <div className="container mx-auto mt-5 px-4 md:px-8" aria-hidden>
          <div className="mx-auto flex max-w-xs items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-primary/15">
              <div
                className="h-full origin-right rounded-full bg-primary will-change-transform"
                style={{ transform: `scaleX(${0.2 + progress * 0.8})`, transformOrigin: isAr ? 'right' : 'left' }}
              />
            </div>
            <div className="flex gap-1.5">
              {categories.map((c, i) => (
                <span
                  key={c.id}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none',
                    i === active ? 'w-5 bg-primary' : 'w-1.5 bg-primary/30'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && (
        <div className="mt-7 text-center">
          <a
            href="/?view=categories"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/30 px-6 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <span dir="rtl">كل التصنيفات</span>
            <span aria-hidden>·</span>
            <span>All Categories</span>
          </a>
        </div>
      )}
    </section>
  );
}

interface CategoryCardProps {
  category: Category;
  isActive: boolean;
  onNavigateGuard: () => boolean;
  ref?: React.Ref<HTMLAnchorElement>;
}

function CategoryCard({ category, isActive, onNavigateGuard, ref }: CategoryCardProps) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(category.image) && !imageError;
  const name = isAr ? category.nameAr || category.nameEn : category.nameEn || category.nameAr;

  return (
    <a
      ref={ref}
      href={`/?view=shop&category=${encodeURIComponent(category.slug.toLowerCase())}`}
      role="listitem"
      aria-label={isAr ? `تصفح فئة ${name}` : `Browse ${name}`}
      draggable={false}
      onClick={(e) => { if (onNavigateGuard()) e.preventDefault(); }}
      className={cn(
        'group relative block aspect-[3/4] w-[68vw] max-w-[280px] shrink-0 snap-center select-none overflow-hidden rounded-3xl bg-card outline-none will-change-transform focus-visible:ring-2 focus-visible:ring-primary sm:w-[240px] lg:w-[260px]',
        'shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)]',
        isActive && 'ring-2 ring-primary/70'
      )}
      style={{
        transform: 'scale(var(--cat-scale, 1))',
        opacity: 'var(--cat-opacity, 1)',
      } as React.CSSProperties}
    >
      {showImage ? (
        <div
          className="absolute inset-0 will-change-transform"
          style={{ transform: 'translateX(var(--cat-parallax, 0px)) scale(1.12)' }}
        >
          <SmartImage
            src={category.image as string}
            onError={() => setImageError(true)}
            alt={name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 68vw, 260px"
          />
        </div>
      ) : (
        <div className="category-placeholder relative flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(160deg,#f7e8e4_0%,#efd9d2_55%,#e7c9c2_100%)] px-3 text-center dark:bg-[linear-gradient(160deg,#2a0d18_0%,#12060d_55%,#070205_100%)]">
          <span className="category-placeholder__icon flex items-center gap-2 text-[#8a4b57] dark:text-[#d9b45c]" aria-hidden>
            <Sparkle className="h-5 w-5" />
            <Moon className="h-9 w-9" />
            <Sparkle className="h-5 w-5" />
          </span>
        </div>
      )}

      <div
        aria-hidden
        className={cn(
          'absolute inset-0 bg-gradient-to-t transition-opacity duration-300 motion-reduce:transition-none',
          showImage
            ? 'from-black/70 via-black/10 to-transparent'
            : 'category-placeholder__overlay from-[#f3ddd6]/90 via-transparent to-transparent dark:from-black/60',
          isActive ? 'opacity-100' : 'opacity-80'
        )}
      />

      <div className={cn('absolute inset-x-0 bottom-0 p-4 pb-5 pe-14', showImage ? 'text-white' : 'text-[#4a2430] dark:text-white')}>
        <h3
          className={cn(
            'line-clamp-1 font-arabic text-lg font-bold leading-snug md:text-xl',
            showImage ? 'text-[#f3e9dc]' : 'category-placeholder__title text-[#4a2430] dark:text-[#f3e9dc]'
          )}
          dir="rtl"
        >
          {name}
        </h3>
        {category._count && (
          <p
            className={cn(
              'mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1',
              showImage
                ? 'category-count bg-black/45 text-[#e8c987] ring-[#d9b45c]/40'
                : 'category-placeholder__count bg-white/60 text-[#7c4049] ring-[#8a4b57]/30 dark:bg-black/45 dark:text-[#e8c987] dark:ring-[#d9b45c]/40'
            )}
            dir="rtl"
          >
            {category._count.products} منتج
          </p>
        )}
        <div aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 opacity-80">
          {isAr ? <ArrowLeft className="h-5 w-5 text-white" /> : <ArrowRight className="h-5 w-5 text-white" />}
        </div>
      </div>
    </a>
  );
}

export function CategoriesSectionSkeleton({ count = 5 }: { count?: number }) {
  return (
    <section className="overflow-hidden bg-muted/30 py-12 md:py-16" aria-hidden>
      <div className="container mx-auto px-4 md:px-8">
        <Skeleton className="mb-8 h-8 w-48" />
      </div>
      <div className="flex gap-4 overflow-hidden px-[16vw] sm:px-[8vw] lg:px-[6vw]">
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton key={i} className="aspect-[3/4] w-[68vw] max-w-[280px] shrink-0 rounded-3xl sm:w-[240px] lg:w-[260px]" />
        ))}
      </div>
    </section>
  );
}
