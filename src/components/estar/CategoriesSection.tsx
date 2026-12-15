'use client';

import { useEffect, useState } from 'react';
import { SmartImage } from './SmartImage';
import { ArrowRight, Moon, Sparkle } from 'lucide-react';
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
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            {title}
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground mt-1 font-arabic" dir="rtl">
            {titleAr}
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
            ? Array.from({ length: limit }).map((_, i) => (
                <CategoryCardSkeleton key={i} />
              ))
            : categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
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
}

function CategoryCard({ category }: CategoryCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [imageError, setImageError] = useState(false);

  const showImage = Boolean(category.image) && !imageError;

  return (
    <a
      href={`/?view=shop&category=${category.slug.toLowerCase()}`}
      className="group block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Card className="relative overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-card">
        {/* Image Container */}
        <div className="relative aspect-square overflow-hidden">
          {showImage ? (
            <SmartImage
              src={category.image as string}
              onError={() => setImageError(true)}
              alt={category.nameEn}
              fill
              className={cn(
                'object-cover transition-transform duration-500',
                isHovered && 'scale-110'
              )}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
            />
          ) : (
            <div
              className="relative flex h-full w-full flex-col items-center justify-center gap-2 bg-[linear-gradient(160deg,#57182c_0%,#2a0a12_55%,#170a10_100%)] px-3 text-center"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%23d9b45c' stroke-opacity='0.14'%3E%3Cpath d='M36 4 L68 36 L36 68 L4 36 Z'/%3E%3C/g%3E%3C/svg%3E\"), linear-gradient(160deg,#57182c 0%,#2a0a12 55%,#170a10 100%)",
              }}
            >
              <span className="flex items-center gap-2 text-[#d9b45c]" aria-hidden>
                <Sparkle className="h-4 w-4" />
                <Moon className="h-6 w-6" />
                <Sparkle className="h-4 w-4" />
              </span>
              <span className="font-arabic text-lg font-semibold text-[#f3e9dc]" dir="rtl">
                {category.nameAr}
              </span>
              <span className="text-xs uppercase tracking-[0.2em] text-[#e8c987]/80">
                {category.nameEn}
              </span>
            </div>
          )}

          {/* Overlay */}
          <div
            className={cn(
              'absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent transition-opacity duration-300',
              isHovered ? 'opacity-100' : 'opacity-80'
            )}
          />
        </div>

        {/* Content */}
        <CardContent className="absolute bottom-0 left-0 right-0 p-4 pe-14 text-white">
          <h3 className="font-semibold text-sm md:text-base line-clamp-1">
            {category.nameEn}
          </h3>
          <p className="text-xs text-white/80 font-arabic line-clamp-1" dir="rtl">
            {category.nameAr}
          </p>
          {category._count && (
            <p className="text-xs text-white/60 mt-1">
              {category._count.products} products
            </p>
          )}

          {/* Arrow indicator */}
          <div
            className={cn(
              'absolute right-4 top-1/2 -translate-y-1/2 transition-all duration-300',
              isHovered ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
            )}
          >
            <ArrowRight className="h-5 w-5 text-white" />
          </div>
        </CardContent>
      </Card>
    </a>
  );
}

function CategoryCardSkeleton() {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <div className="relative aspect-square">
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
