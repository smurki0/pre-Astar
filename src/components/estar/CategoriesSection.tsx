'use client';

import { useEffect, useState } from 'react';
import { SmartImage } from './SmartImage';
import { ArrowLeft, ArrowRight, Moon, Sparkle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { csrfFetch } from '@/lib/csrf-fetch'

interface Category {
  id: string;
  nameEn: string;
  nameAr: string;
  slug: string;
  image: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  _count?: {
    products: number;
  };
}

interface CategoriesSectionProps {
  title?: string;
  titleAr?: string;
  limit?: number;
}

export function CategoriesSection({
  title = 'Shop by Category',
  titleAr = 'تسوقي حسب الفئة',
  limit = 6,
}: CategoriesSectionProps) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await csrfFetch('/api/categories');
        if (!response.ok) {
          throw new Error('Failed to fetch categories');
        }
        const data = await response.json();
        // Hide empty categories until they actually have products.
        const stocked = (Array.isArray(data) ? data : []).filter(
          (c: Category) => (c._count?.products ?? 0) > 0
        );
        setCategories(stocked.slice(0, limit));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, [limit]);

  if (error) {
    return null;
  }

  if (!loading && categories.length === 0) {
    return null;
  }

  return (
    <section className="py-12 md:py-16 bg-muted/30">
      <div className="container mx-auto px-4 md:px-8">
        {/* Section Header */}
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground font-arabic" dir={isAr ? 'rtl' : 'ltr'}>
            {isAr ? titleAr : title}
          </h2>
          <p className="text-base md:text-lg text-muted-foreground mt-1" dir={isAr ? 'ltr' : 'rtl'}>
            {isAr ? title : titleAr}
          </p>
        </div>

        {/* Categories Grid */}
        <div
          className={cn(
            'grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6',
            categories.length >= 6
              ? 'lg:grid-cols-6'
              : categories.length === 5
                ? 'lg:grid-cols-5'
                : 'lg:grid-cols-4'
          )}
        >
          {loading
            ? Array.from({ length: Math.min(limit, 5) }).map((_, i) => (
                <CategoryCardSkeleton key={i} />
              ))
            : categories.map((category, index) => (
                <div
                  key={category.id}
                  className={cn(
                    categories.length % 2 === 1 && index === categories.length - 1 && 'col-span-2 md:col-span-1'
                  )}
                >
                  <CategoryCard category={category} wide={categories.length % 2 === 1 && index === categories.length - 1} />
                </div>
              ))}
        </div>

        {/* View all categories */}
        {!loading && (
          <div className="mt-8 text-center">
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
      </div>
    </section>
  );
}

interface CategoryCardProps {
  category: Category;
  wide?: boolean;
}

function CategoryCard({ category, wide = false }: CategoryCardProps) {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [isHovered, setIsHovered] = useState(false);
  const [imageError, setImageError] = useState(false);

  const showImage = Boolean(category.image) && !imageError;

  return (
    <a
      href={`/?view=shop&category=${encodeURIComponent(category.slug.toLowerCase())}`}
      className="group block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Card className="relative gap-0 overflow-hidden border-0 py-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-card">
        {/* Image Container */}
        <div className={cn("relative overflow-hidden", wide ? "aspect-[16/10] md:aspect-[3/4]" : "aspect-[3/4]")}>
          {showImage ? (
            <SmartImage
              src={category.image as string}
              onError={() => setImageError(true)}
              alt={isAr ? category.nameAr || category.nameEn : category.nameEn || category.nameAr}
              fill
              className={cn(
                'object-cover transition-transform duration-500',
                isHovered && 'scale-110'
              )}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
            />
          ) : (
            <div
              className="category-placeholder relative flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(160deg,#f7e8e4_0%,#efd9d2_55%,#e7c9c2_100%)] px-3 text-center dark:bg-[linear-gradient(160deg,#2a0d18_0%,#12060d_55%,#070205_100%)]"
            >
              <span className="category-placeholder__icon flex items-center gap-2 text-[#8a4b57] dark:text-[#d9b45c]" aria-hidden>
                <Sparkle className="h-5 w-5" />
                <Moon className="h-9 w-9" />
                <Sparkle className="h-5 w-5" />
              </span>
            </div>
          )}

          {/* Overlay */}
          <div
            className={cn(
              'absolute inset-0 bg-gradient-to-t transition-opacity duration-300',
              showImage ? 'from-black/60 via-transparent to-transparent' : 'category-placeholder__overlay from-[#f3ddd6]/90 via-transparent to-transparent dark:from-black/60',
              isHovered ? 'opacity-100' : 'opacity-80'
            )}
          />
        </div>

        {/* Content */}
        <CardContent className={cn("absolute bottom-0 left-0 right-0 p-4 pb-5 pe-14", showImage ? "text-white" : "text-[#4a2430] dark:text-white")}>
          <h3 className={cn("font-arabic text-base font-semibold leading-snug line-clamp-1 md:text-lg", showImage ? "text-[#f3e9dc]" : "category-placeholder__title text-[#4a2430] dark:text-[#f3e9dc]")} dir="rtl">
            {isAr ? category.nameAr : category.nameEn || category.nameAr}
          </h3>
          {category._count && (
            <p className={cn("mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 backdrop-blur-sm", showImage ? "category-count bg-black/45 text-[#e8c987] ring-[#d9b45c]/40" : "category-placeholder__count bg-white/60 text-[#7c4049] ring-[#8a4b57]/30 dark:bg-black/45 dark:text-[#e8c987] dark:ring-[#d9b45c]/40")} dir="rtl">
              {category._count.products} منتج
            </p>
          )}

          {/* Arrow indicator */}
          <div
            className={cn(
              'absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300',
              isHovered ? 'opacity-100 translate-x-0' : 'opacity-70 md:opacity-0 md:translate-x-2'
            )}
          >
            {isAr ? <ArrowLeft className="h-5 w-5 text-white" /> : <ArrowRight className="h-5 w-5 text-white" />}
          </div>
        </CardContent>
      </Card>
    </a>
  );
}

function CategoryCardSkeleton() {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <div className="relative aspect-[3/4]">
        <Skeleton className="w-full h-full" />
      </div>
      <CardContent className="p-4">
        <Skeleton className="h-4 w-24 mb-2" />
        <Skeleton className="h-3 w-20" />
      </CardContent>
    </Card>
  );
}

// Export skeleton for the entire section
export function CategoriesSectionSkeleton({ count = 6 }: { count?: number }) {
  return (
    <section className="py-12 md:py-16 bg-muted/30">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center mb-8 md:mb-12">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-6 w-32 mx-auto mt-2" />
        </div>
        <div
          className={cn(
            'grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6',
            count >= 6
              ? 'lg:grid-cols-6'
              : count === 5
                ? 'lg:grid-cols-5'
                : 'lg:grid-cols-4'
          )}
        >
          {Array.from({ length: count }).map((_, i) => (
            <CategoryCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
