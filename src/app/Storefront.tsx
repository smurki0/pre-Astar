'use client'

import * as React from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Header } from '@/components/estar/Header'
import { useLanguage } from '@/lib/i18n'
import { productNames } from '@/lib/product-name'
import { Footer } from '@/components/estar/Footer'
import { HeroSection } from '@/components/estar/HeroSection'
import { FeaturedProducts } from '@/components/estar/FeaturedProducts'
import { CategoriesSection } from '@/components/estar/CategoriesSection'
import { CategoriesPage } from '@/components/estar/CategoriesPage'
import { TestimonialsSection } from '@/components/estar/TestimonialsSection'
import { ProductGrid } from '@/components/estar/ProductGrid'
import { ProductDetails } from '@/components/estar/ProductDetails'
import { ProductFilters, type FilterState } from '@/components/estar/ProductFilters'
import { PromoBanners } from '@/components/estar/PromoBanners'
import { CheckoutForm } from '@/components/estar/CheckoutForm'
import { AuthModal } from '@/components/estar/AuthModal'
import { AuthShowcasePanel, AuthMobileBand, AuthBenefitCards, AuthDecor } from '@/components/estar/AuthVisuals'
import { UserProfile } from '@/components/estar/UserProfile'
import { AboutPage } from '@/components/estar/AboutPage'
import { ContactPage } from '@/components/estar/ContactPage'
import { PolicyPage } from '@/components/estar/PolicyPage'
import { TrustStrip } from '@/components/estar/TrustStrip'
import { BrandServicesSection } from '@/components/estar/BrandServicesSection'
import { AdminLayout } from '@/components/estar/AdminLayout'
import { AdminStats } from '@/components/estar/AdminStats'
import { AdminProducts } from '@/components/estar/AdminProducts'
import { AdminOrders } from '@/components/estar/AdminOrders'
import { AdminUsers } from '@/components/estar/AdminUsers'
import { AdminDiscounts } from '@/components/estar/AdminDiscounts'
import { AdminSettings } from '@/components/estar/AdminSettings'
import { AdminBanners } from '@/components/estar/AdminBanners'
import { AdminCategories } from '@/components/estar/AdminCategories'
import { AdminContactMessages } from '@/components/estar/AdminContactMessages'
import { AdminNewsletter } from '@/components/estar/AdminNewsletter'
import { AdminReviews } from '@/components/estar/AdminReviews'
import { AdminWhatsApp } from '@/components/estar/AdminWhatsApp'
import { CartDrawer } from '@/components/estar/CartDrawer'
import { SmartImage } from '@/components/estar/SmartImage'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { categoryIntro, categoryTitle } from '@/lib/seo-content'
import { useCartStore, useWishlistStore } from '@/store'
import { useSession } from '@/hooks/useSession'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Heart, 
  ShoppingBag, 
  Trash2, 
  ArrowLeft,
  Package,
  Search,
  Grid3X3,
  LayoutGrid,
  ChevronRight,
  Home as HomeIcon,
  User,
  Shield,
  SlidersHorizontal,
  ChevronDown,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Snowflake,
  Sparkles,
  MessageCircle,
} from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { csrfFetch } from '@/lib/csrf-fetch'
import { forgotPasswordWhatsAppUrl } from '@/lib/password-recovery'

// Types
type ViewType = 
  | 'home' 
  | 'shop' 
  | 'categories' 
  | 'product' 
  | 'cart' 
  | 'checkout' 
  | 'wishlist' 
  | 'about'
  | 'contact'
  | 'shipping'
  | 'returns'
  | 'privacy'
  | 'terms'
  | 'login' 
  | 'profile' 
  | 'orders' 
  | 'admin'

type AdminSection = 'dashboard' | 'products' | 'orders' | 'users' | 'discounts' | 'settings' | 'banners' | 'categories' | 'contact' | 'newsletter' | 'reviews' | 'whatsapp'

// Main App Component
function AppContent() {
  // Theme-based background gradients were removed; keep original theming behavior
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // Get current view from URL params
  const view = (searchParams.get('view') as ViewType) || 'home'
  const productId = searchParams.get('id')
  const categoryParam = searchParams.get('category')
  const searchParam = searchParams.get('search')
  const adminSection = (searchParams.get('section') as AdminSection) || 'dashboard'
  
  // Stores
  const { items: cartItems, removeItem, updateQuantity, getTotal, clearCart } = useCartStore()
  const { items: wishlistItems } = useWishlistStore()
  const session = useSession()
  const { settings: siteSettings } = useSiteSettings()
  const wishlistEnabled = siteSettings.enable_wishlist !== 'false'
  const { isAuthenticated, isAdmin, isLoading: sessionLoading } = session
  
  // Mounted state for hydration
  const [mounted, setMounted] = React.useState(false)
  
  // UI State
  const [authModalOpen, setAuthModalOpen] = React.useState(false)
  const [filters, setFilters] = React.useState<FilterState>({
    categories: categoryParam ? [categoryParam] : [],
    priceRange: [0, 10000],
    sizes: [],
    colors: [],
    sort: 'newest',
  })
  const [searchQuery, setSearchQuery] = React.useState(searchParam || '')
  const [gridView, setGridView] = React.useState<'grid' | 'list'>('grid')
  
  // Set mounted after hydration
  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Warm the main pages once so moving between them is instant.
  React.useEffect(() => {
    ;['/', '/?view=shop', '/?view=about', '/?view=contact'].forEach((href) =>
      router.prefetch(href)
    )
  }, [router])

  // Scroll to top whenever the "view" changes. The whole app lives on a single
  // route ("/") and only swaps content via ?view= query params, so Next.js does
  // NOT auto-reset scroll. Without this, clicking a link near the bottom changes
  // the URL and content but leaves the viewport where it was, so it looks like
  // the page never navigated.
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    // NOTE: the old `document.body.style.pointerEvents = ''` band-aid was removed.
    // The stuck body lock was a *symptom* of a crash in FaviconManager aborting
    // React's cleanup phase (so Radix never restored pointer-events). With the
    // real crash fixed, Radix cleans up normally and no reset is needed.
  }, [view, productId, adminSection])
  
  // Update filters when category param changes
  React.useEffect(() => {
    if (categoryParam) {
      setFilters(prev => ({
        ...prev,
        categories: [categoryParam],
      }))
    }
  }, [categoryParam])
  
  // Update search query when search param changes
  React.useEffect(() => {
    if (searchParam) {
      setSearchQuery(searchParam)
    }
  }, [searchParam])
  
  // Navigation helper
  const navigateTo = (newView: ViewType, params?: Record<string, string>) => {
    const urlParams = new URLSearchParams()
    urlParams.set('view', newView)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        urlParams.set(key, value)
      })
    }
    router.push(`/?${urlParams.toString()}`)
  }

  // Render based on current view
  const renderContent = () => {
    if (view === 'admin') {
      return (
        <AdminLayout>
          {adminSection === 'dashboard' && <AdminStats />}
          {adminSection === 'products' && <AdminProducts />}
          {adminSection === 'orders' && <AdminOrders />}
          {adminSection === 'users' && <AdminUsers />}
          {adminSection === 'discounts' && <AdminDiscounts />}
          {adminSection === 'settings' && <AdminSettings />}
          {adminSection === 'banners' && <AdminBanners />}
          {adminSection === 'categories' && <AdminCategories />}
          {adminSection === 'contact' && <AdminContactMessages />}
          {adminSection === 'newsletter' && <AdminNewsletter />}
          {adminSection === 'reviews' && <AdminReviews />}
          {adminSection === 'whatsapp' && <AdminWhatsApp />}
        </AdminLayout>
      )
    }

    // Regular routes with header and footer
    return (
      <div className="min-h-screen flex flex-col bg-background dark:bg-transparent">
        <Header />
        <main className="flex-1">
          {view === 'home' && <HomePage navigateTo={navigateTo} />}
          {view === 'shop' && (
            <ShopPage 
              navigateTo={navigateTo} 
              filters={filters} 
              setFilters={setFilters} 
              searchQuery={searchQuery} 
              setSearchQuery={setSearchQuery} 
              gridView={gridView} 
              setGridView={setGridView} 
              categoryParam={categoryParam} 
            />
          )}
          {view === 'product' && productId && <ProductPage productId={productId} navigateTo={navigateTo} />}
          {view === 'cart' && <CartPage navigateTo={navigateTo} />}
          {view === 'checkout' && <CheckoutPage navigateTo={navigateTo} />}
          {view === 'wishlist' && (wishlistEnabled
            ? <WishlistPage navigateTo={navigateTo} />
            : <HomePage navigateTo={navigateTo} />)}
          {view === 'categories' && <CategoriesPage />}
          {view === 'about' && <AboutPage />}
          {view === 'contact' && <ContactPage />}
          {view === 'shipping' && <PolicyPage kind="shipping" />}
          {view === 'returns' && <PolicyPage kind="returns" />}
          {view === 'privacy' && <PolicyPage kind="privacy" />}
          {view === 'terms' && <PolicyPage kind="terms" />}
          {view === 'login' && <LoginPage navigateTo={navigateTo} />}
          {view === 'profile' && <ProfilePage navigateTo={navigateTo} />}
          {view === 'orders' && <OrdersPage navigateTo={navigateTo} />}
        </main>
        {/* Admin-managed promotional banners (position: footer) shown above the site footer */}
        <PromoBanners position="footer" title="Special Offers" titleAr="عروض خاصة" />
        <Footer />
      </div>
    )
  }

  // Main render
  return (
    <>
      {renderContent()}
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </>
  )
}

// Home Page Component
function HomePage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const { settings } = useSiteSettings()
  
  const showTestimonials = settings.show_testimonials !== 'false'
  const featuredProductsCount = parseInt(settings.featured_products_count) || 8

  return (
    <>
      <HeroSection />
      {/* Trust strip: the real ordering terms, up front (admin-editable) */}
      <TrustStrip value={settings.trust_items} />
      <FeaturedProducts 
        title="Featured Products" 
        titleAr="منتجات مميزة" 
        limit={featuredProductsCount} 
      />
      <CategoriesSection title="Shop by Category" titleAr="تسوقي حسب الفئة" limit={6} />
      {/* Brand + services: who ASTAR | أبو أنس is and how ordering works */}
      <BrandServicesSection navigateTo={navigateTo} />
      {showTestimonials && (
        <TestimonialsSection title="What Our Customers Say" titleAr="ماذا يقول عملاؤنا" />
      )}
    </>
  )
}

// Shop Page Component
function ShopPage({ 
  navigateTo, 
  filters, 
  setFilters, 
  searchQuery, 
  setSearchQuery,
  gridView,
  setGridView,
  categoryParam,
}: { 
  navigateTo: (view: ViewType, params?: Record<string, string>) => void
  filters: FilterState
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>
  searchQuery: string
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>
  gridView: 'grid' | 'list'
  setGridView: React.Dispatch<React.SetStateAction<'grid' | 'list'>>
  categoryParam?: string | null
}) {
  const router = useRouter()
  const { settings: siteSettings } = useSiteSettings()
  const announcementEnabled = siteSettings.announcement_enabled === 'true'
  const [chipCategories, setChipCategories] = React.useState<{ id: string; slug: string; nameAr: string; descriptionAr?: string | null }[]>([])
  // Filter sidebar is collapsible on mobile so it never pushes the
  // product grid off-screen; always visible on lg+.
  const [filtersOpen, setFiltersOpen] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    csrfFetch('/api/categories')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return
        setChipCategories(
          data
            .filter((c: { _count?: { products?: number } }) => (c._count?.products ?? 0) > 0)
            .map((c: { id: string; slug: string; nameAr: string; descriptionAr?: string | null }) => ({ id: c.id, slug: c.slug, nameAr: c.nameAr, descriptionAr: c.descriptionAr }))
        )
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const activeChip = filters.categories[0] ?? null
  // The filter sidebar stores the category ID (it resolves the URL slug to
  // an id on load), while chips and the URL carry the slug — match either,
  // or the heading/intro and the active chip silently fall back to generic.
  const activeCategory =
    chipCategories.find(
      (c) =>
        c.id === activeChip ||
        c.slug.toLowerCase() === activeChip?.toLowerCase() ||
        (activeChip !== null && c.slug.toLowerCase() === categoryParam?.toLowerCase())
    ) ?? null
  // Before the categories request lands, a known category slug in the URL
  // is enough for its own heading/intro (seo-content matches on slug).
  const headingCategory =
    activeCategory ??
    (activeChip !== null && categoryParam && /(abaya|ednaa|niqab|dress|hijab)/i.test(categoryParam)
      ? { slug: categoryParam, nameAr: '', descriptionAr: null }
      : null)
  const selectChip = (slug: string | null) => {
    setFilters((prev) => ({ ...prev, categories: slug ? [slug] : [] }))
    router.push(slug ? `/?view=shop&category=${slug}` : '/?view=shop', { scroll: false })
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <a href="/" className="transition-colors hover:text-[#7c3745] dark:hover:text-primary" aria-label="الرئيسية">
          <HomeIcon className="h-4 w-4" />
        </a>
        <ChevronRight className="h-4 w-4" />
        {activeCategory ? (
          <>
            <a href="/?view=shop" className="transition-colors hover:text-[#7c3745] dark:hover:text-primary">المتجر</a>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground font-medium">{activeCategory.nameAr}</span>
          </>
        ) : (
          <span className="text-foreground font-medium">المتجر</span>
        )}
      </nav>

      {/* Page Header: category pages get their own heading + intro so each
          category is a real landing page, not a filtered duplicate.
          Styled as a premium intro card in the site's own language:
          theme-variable surfaces (burgundy-gold evening, cream light, icy
          winter all follow automatically), a fine accent divider, and
          background-only crescent/sparkle ornaments behind the text —
          never over products. Compact, so products stay close. */}
      <div className="category-intro-card relative mb-8 overflow-hidden rounded-3xl border border-border bg-[linear-gradient(135deg,var(--card),var(--muted))] px-5 py-6 shadow-[0_18px_45px_-24px_rgba(60,20,35,0.45)] sm:px-8 sm:py-7 dark:shadow-[0_0_55px_-18px_rgba(212,175,95,0.35)]">
        {/* Ornaments: background layer only, clipped by the card */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <svg viewBox="0 0 24 24" fill="currentColor" className="absolute -top-6 end-6 h-28 w-28 rotate-12 text-primary opacity-[0.07] dark:opacity-[0.13]">
            <path d="M20.6 14.2A8.8 8.8 0 0 1 9.8 3.4a.6.6 0 0 0-.8-.8 10.4 10.4 0 1 0 12.4 12.4.6.6 0 0 0-.8-.8Z" />
          </svg>
          <svg viewBox="0 0 24 24" fill="currentColor" className="absolute bottom-4 end-32 h-4 w-4 text-primary opacity-25 dark:opacity-40">
            <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" />
          </svg>
          <svg viewBox="0 0 24 24" fill="currentColor" className="absolute top-6 end-40 h-2.5 w-2.5 text-primary opacity-20 dark:opacity-35">
            <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" />
          </svg>
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-primary/50 to-transparent" />
        </div>

        <div className="relative z-10">
          <span className="shop-brand-pill inline-flex items-center gap-2 rounded-full border border-primary/30 bg-background/50 px-3 py-1 text-xs font-semibold tracking-wide text-[#7c3745] dark:text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            ASTAR | أبو أنس
          </span>
          <h1 className="mt-3 text-3xl font-bold leading-snug text-foreground sm:text-4xl">
            {headingCategory ? categoryTitle(headingCategory.slug, headingCategory.nameAr) : 'عبايات وإدناء ونقاب وملابس محجبات'}
          </h1>
          {/* Fine accent divider with a small diamond */}
          <div aria-hidden="true" className="mt-3 flex items-center gap-2">
            <span className="h-px w-14 bg-gradient-to-l from-primary/80 to-primary/10" />
            <span className="h-1.5 w-1.5 rotate-45 bg-primary/80" />
            <span className="h-px w-6 bg-primary/25" />
          </div>
          <p className="mt-3 max-w-3xl leading-loose text-muted-foreground">
            {headingCategory
              ? (headingCategory.descriptionAr?.trim() && headingCategory.descriptionAr.trim().length >= 40
                  ? headingCategory.descriptionAr.trim()
                  : categoryIntro(headingCategory.slug, headingCategory.nameAr))
              : 'تسوقي عبايات وإدناء ونقاب وفساتين محتشمة من ASTAR أبو أنس في الإسكندرية، والدفع عند الاستلام والتوصيل داخل الإسكندرية 50 جنيهًا.'}
          </p>
          {chipCategories.length > 0 && (
            <nav aria-label="تصنيفات أخرى" className="mt-5 flex flex-wrap gap-2 text-sm">
              {/* Refined pills; deep burgundy text in light mode for
                  contrast on cream, gold in the evening theme. */}
              <a
                href="/?view=shop"
                className="category-pill inline-flex h-9 items-center rounded-full border border-[#7c3745]/35 bg-background/60 px-4 font-semibold text-[#7c3745] transition-colors hover:border-[#7c3745] hover:bg-[#7c3745] hover:text-white dark:border-primary/40 dark:text-primary dark:hover:bg-primary dark:hover:text-primary-foreground"
              >
                كل المنتجات
              </a>
              {chipCategories
                .filter((c) => c.slug.toLowerCase() !== activeCategory?.slug.toLowerCase())
                .map((c) => (
                  <a
                    key={c.slug}
                    href={`/?view=shop&category=${c.slug}`}
                    className="category-pill inline-flex h-9 items-center rounded-full border border-[#7c3745]/35 bg-background/60 px-4 font-semibold text-[#7c3745] transition-colors hover:border-[#7c3745] hover:bg-[#7c3745] hover:text-white dark:border-primary/40 dark:text-primary dark:hover:bg-primary dark:hover:text-primary-foreground"
                  >
                    {c.nameAr}
                  </a>
                ))}
              <a
                href="/?view=categories"
                className="category-pill inline-flex h-9 items-center rounded-full border border-[#7c3745]/35 bg-background/60 px-4 font-semibold text-[#7c3745] transition-colors hover:border-[#7c3745] hover:bg-[#7c3745] hover:text-white dark:border-primary/40 dark:text-primary dark:hover:bg-primary dark:hover:text-primary-foreground"
              >
                كل التصنيفات
              </a>
            </nav>
          )}
        </div>
      </div>

      {/* Search and View Toggle */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="ابحث عن منتج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={gridView === 'grid' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setGridView('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={gridView === 'list' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setGridView('list')}
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Category chips: quick mobile navigation, sticky under the header */}
      {chipCategories.length > 0 && (
        <div
          className={cn(
            // Sit exactly under the sticky header: announcement bar
            // (h-11 / sm:h-10, when enabled) + header row (h-16) + border.
            'sticky z-40 -mx-4 mb-4 bg-background/95 px-4 py-2 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none',
            announcementEnabled
              ? 'top-[6.8125rem] sm:top-[6.5625rem]'
              : 'top-[4.0625rem]'
          )}
        >
          <div className="flex gap-2 overflow-x-auto px-1 pb-1.5 pt-0.5 scroll-px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => selectChip(null)}
              aria-pressed={!activeChip}
              className={cn(
                'h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                !activeChip
                  ? 'chip-active border-[#7c3745] bg-[#7c3745] font-semibold text-white dark:border-[#d4af5f] dark:bg-[#d4af5f] dark:text-[#241203]'
                  : 'border-border bg-background text-foreground hover:border-[#7c3745]/60 dark:hover:border-[#d4af5f]/60'
              )}
            >
              الكل
            </button>
            {chipCategories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => selectChip(cat.slug)}
                aria-pressed={activeCategory?.slug === cat.slug}
                className={cn(
                  'h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                  activeCategory?.slug === cat.slug
                    ? 'chip-active border-[#7c3745] bg-[#7c3745] font-semibold text-white dark:border-[#d4af5f] dark:bg-[#d4af5f] dark:text-[#241203]'
                    : 'border-border bg-background text-foreground hover:border-[#7c3745]/60 dark:hover:border-[#d4af5f]/60'
                )}
              >
                {cat.nameAr}
              </button>
            ))}
            {/* End spacer: scroll-container inline-end padding is ignored
                in RTL, so the last chip needs real space to not clip.
                w-4 + the flex gap gives a full chip-edge margin at the
                scrolled end in light, evening and winter themes. */}
            <span aria-hidden="true" className="w-4 shrink-0" />
          </div>
        </div>
      )}

      {/* Mobile filters toggle (sidebar is collapsed by default on small screens) */}
      <Button
        type="button"
        variant="outline"
        className="mb-4 w-full justify-between lg:hidden"
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen((open) => !open)}
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          الفلاتر
        </span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', filtersOpen && 'rotate-180')} />
      </Button>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Sidebar — kept banner-free so filters stay fully
            visible and products start immediately. */}
        <div className={cn('min-w-0 shrink-0 space-y-6 lg:block lg:w-64', filtersOpen ? 'block' : 'hidden')}>
          <ProductFilters
            onFilterChange={setFilters}
            initialCategory={categoryParam || undefined}
          />
        </div>

        {/* Products Grid */}
        <div className="flex-1 min-w-0 relative">
          <ProductGrid
            filters={filters}
            searchQuery={searchQuery}
            gridView={gridView}
            onProductClick={(slug) => router.push(`/product/${slug}`)}
          />
        </div>
      </div>

      {/* Promo banner: slim elegant strip BELOW the product grid, so it
          never obscures the filters or crowds the products. Same
          admin-managed sidebar banners, content and links unchanged. */}
      <PromoBanners position="sidebar" variant="strip" className="mt-10" />
    </div>
  )
}

// Product Page Component
function ProductPage({ productId, navigateTo }: { productId: string; navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  return (
    <div className="container mx-auto px-4 py-8">
      <ProductDetails productId={productId} />
    </div>
  )
}

// Cart Page Component
function CartPage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const { language } = useLanguage()
  const { items, removeItem, updateQuantity, getTotal, clearCart } = useCartStore()

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="h-12 w-12 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">سلة التسوق فارغة</h1>
          <p className="text-muted-foreground mb-6">لم تقومي بإضافة أي منتجات بعد</p>
          <Button onClick={() => navigateTo('shop')} size="lg">
            تسوقي الآن
            <ArrowLeft className="h-4 w-4 mr-2" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigateTo('home')} className="hover:text-primary transition-colors">
          <HomeIcon className="h-4 w-4" />
        </button>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">سلة التسوق</span>
      </nav>

      <h1 className="text-3xl font-bold text-foreground mb-8">سلة التسوق</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <Card key={`${item.productId}-${item.variantId}`}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="relative w-24 h-24 bg-muted rounded-lg flex-shrink-0 overflow-hidden">
                    {item.product.images?.[0]?.url ? (
                      <SmartImage
                        src={item.product.images[0].url}
                        alt={item.product.nameAr}
                        fill
                        sizes="96px"
                        quality={60}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Package className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{productNames(item.product, language).primary}</h3>
                    {productNames(item.product, language).secondary && <p className="text-sm text-muted-foreground" dir={language === 'ar' ? 'ltr' : 'rtl'}>{productNames(item.product, language).secondary}</p>}
                    {item.variantId && (
                      <p className="text-sm text-muted-foreground mt-1">
                        المقاس: {item.product.variants.find(v => v.id === item.variantId)?.size || '-'}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.productId, item.variantId, Math.max(1, item.quantity - 1))}
                        >
                          -
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                        >
                          +
                        </Button>
                      </div>
                      <span className="font-medium text-primary">
                        {((item.product.variants.find(v => v.id === item.variantId)?.price || item.product.price) * item.quantity).toLocaleString()} ج.م
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => removeItem(item.productId, item.variantId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          
          <Button variant="outline" onClick={clearCart} className="text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            إفراغ السلة
          </Button>
        </div>

        {/* Order Summary */}
        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>ملخص الطلب</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-muted-foreground">
                <span>المجموع الفرعي</span>
                <span>{getTotal().toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>الشحن</span>
                <span>سيحسب عند الدفع</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>الإجمالي</span>
                <span>{getTotal().toLocaleString()} ج.م</span>
              </div>
              <Button 
                className="w-full" 
                size="lg"
                onClick={() => navigateTo('checkout')}
              >
                إتمام الشراء
                <ArrowLeft className="h-4 w-4 mr-2" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigateTo('shop')}
              >
                متابعة التسوق
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Checkout Page Component
function CheckoutPage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const { items, getTotal, clearCart } = useCartStore()
  const [orderPlaced, setOrderPlaced] = React.useState(false)

  if (items.length === 0 && !orderPlaced) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">لا توجد منتجات للدفع</h1>
          <Button onClick={() => navigateTo('shop')} className="mt-4">
            تسوقي الآن
          </Button>
        </div>
      </div>
    )
  }

  if (orderPlaced) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="h-10 w-10 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">تم تقديم طلبك بنجاح!</h1>
          <p className="text-muted-foreground mb-6">
            شكراً لك! سيتم التواصل معك قريباً لتأكيد الطلب
          </p>
          <Button onClick={() => navigateTo('orders')}>
            عرض طلباتي
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <CheckoutForm 
        onSuccess={() => {
          clearCart()
          setOrderPlaced(true)
        }}
      />
    </div>
  )
}

// Wishlist Page Component
function WishlistPage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const { language } = useLanguage()
  const { items, removeItem } = useWishlistStore()

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
            <Heart className="h-12 w-12 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">قائمة المفضلة فارغة</h1>
          <p className="text-muted-foreground mb-6">لم تقومي بإضافة أي منتجات للمفضلة بعد</p>
          <Button onClick={() => navigateTo('shop')} size="lg">
            تسوقي الآن
            <ArrowLeft className="h-4 w-4 mr-2" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigateTo('home')} className="hover:text-primary transition-colors">
          <HomeIcon className="h-4 w-4" />
        </button>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">المفضلة</span>
      </nav>

      <h1 className="text-3xl font-bold text-foreground mb-8">
        قائمة المفضلة
        <Badge variant="secondary" className="mr-3">{items.length}</Badge>
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {items.map((item, index) => (
          <Card key={item.productId} className="group relative overflow-hidden">
            <CardContent className="p-0">
              <div className="relative aspect-[3/4] bg-muted overflow-hidden">
                {item.product.images?.[0]?.url ? (
                  <SmartImage
                    src={item.product.images[0].url}
                    alt={item.product.nameAr}
                    fill
                    priority={index < 4}
                    fetchPriority={index < 4 ? 'high' : undefined}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Package className="h-12 w-12" />
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 bg-white/80 hover:bg-white text-destructive hover:text-destructive"
                  onClick={() => removeItem(item.productId)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-4">
                <h3 className="font-medium text-foreground text-sm mb-1 line-clamp-2">
                  {productNames(item.product, language).primary}
                </h3>
                {productNames(item.product, language).secondary && <p className="text-xs text-muted-foreground mb-2" dir={language === 'ar' ? 'ltr' : 'rtl'}>{productNames(item.product, language).secondary}</p>}
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-primary">
                    {item.product.price.toLocaleString()} ج.م
                  </span>
                </div>
                <Button 
                  className="w-full mt-3" 
                  size="sm"
                  onClick={() => navigateTo('product', { id: item.productId })}
                >
                  عرض المنتج
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

// Login Page Component
function LoginPage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const session = useSession()
  const isAuthenticated = session.isAuthenticated
  
  // Local state
  const [isLogin, setIsLogin] = React.useState(true)
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [name, setName] = React.useState('')
  const [phone, setPhone] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [showForgotHelp, setShowForgotHelp] = React.useState(false)
  const { settings } = useSiteSettings()
  const reduceMotion = useReducedMotion()
  const winter = settings.winter_theme_enabled === 'true'
  const winterSnow = winter && settings.winter_snow_enabled !== 'false'

  React.useEffect(() => {
    if (isAuthenticated) {
      navigateTo('home')
    }
  }, [isAuthenticated, navigateTo])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      if (isLogin) {
        // Login
        const result = await session.login(email, password)
        if (result.success) {
          const user = session.user
          if (user?.role === 'admin') {
            navigateTo('admin', { section: 'dashboard' })
          } else {
            navigateTo('home')
          }
        } else {
          setError(result.error || 'خطأ في تسجيل الدخول')
        }
      } else {
        // Register then auto-login
        const registerResponse = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ name, email, password, phone }),
        })
        
        if (!registerResponse.ok) {
          const regData = await registerResponse.json()
          setError(regData.error || 'خطأ في إنشاء الحساب')
          return
        }
        
        // Auto-login
        const result = await session.login(email, password)
        if (result.success) {
          navigateTo('home')
        } else {
          setError(result.error || 'تم الإنشاء لكن خطأ في تسجيل الدخول')
        }
      }
    } catch (err) {
      console.error('Auth error:', err)
      setError('حدث خطأ في الاتصال')
    } finally {
      setLoading(false)
    }
  }

  const accentText = winter ? 'text-sky-700 dark:text-sky-300' : 'text-primary'
  const inputClass = cn(
    'h-12 ps-11 pe-4 text-base transition-shadow focus-visible:ring-2',
    winter ? 'focus-visible:ring-sky-400/60' : 'focus-visible:ring-primary/40',
  )
  const iconClass = cn(
    'pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 transition-all duration-200 group-focus-within:scale-110',
    winter
      ? 'text-sky-500 group-focus-within:text-sky-600'
      : 'text-primary/60 group-focus-within:text-primary',
  )
  const fieldWrapClass = 'group relative'

  return (
    <div className="container relative mx-auto px-4 py-8 sm:py-14">
      <AuthDecor winter={winter} winterSnow={winterSnow} className="opacity-60" />
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative mx-auto max-w-md lg:max-w-5xl"
      >
        <Card className={cn(
          'relative overflow-hidden rounded-3xl border shadow-xl lg:grid lg:grid-cols-[1fr_1.05fr]',
          winter
            ? 'border-sky-200/70 shadow-sky-200/40 dark:border-sky-900/60 dark:shadow-sky-950/40'
            : 'border-[#b98a8a]/30 shadow-[#8a5a5a]/10',
        )}>
          <AuthShowcasePanel winter={winter} winterSnow={winterSnow} />
          <div className="relative min-w-0">
          <AuthMobileBand winter={winter} winterSnow={winterSnow} />
          {/* Brand accent strip */}
          <div
            aria-hidden
            className={cn(
              'hidden h-2 w-full lg:block',
              winter
                ? 'bg-gradient-to-l from-[#123a5f] via-[#2e6ea6] to-sky-300'
                : 'bg-gradient-to-l from-[#8a5a5a] via-[#b98a8a] to-[#e3c8c8]',
            )}
          />
          {winterSnow && (
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-2 flex justify-between px-5 text-sky-300/70 dark:text-sky-700/70">
              <Snowflake className={cn('h-5 w-5', !reduceMotion && 'animate-pulse')} />
              <Snowflake className={cn('mt-3 h-4 w-4', !reduceMotion && 'animate-pulse')} />
              <Snowflake className={cn('h-6 w-6', !reduceMotion && 'animate-pulse')} />
            </div>
          )}
          <CardHeader className="px-6 pb-2 pt-6 text-center sm:px-8 lg:pt-8">
            <motion.div
              initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 20 }}
              className={cn(
                'mx-auto mb-4 hidden h-16 w-16 items-center justify-center rounded-full ring-4 lg:flex',
                winter
                  ? 'bg-sky-100 text-sky-700 ring-sky-100/60 dark:bg-sky-900/40 dark:text-sky-300 dark:ring-sky-900/30'
                  : 'bg-[#8a5a5a]/10 text-[#8a5a5a] ring-[#b98a8a]/15',
              )}
            >
              {winter ? <Snowflake className="h-8 w-8" /> : <Sparkles className="h-8 w-8" />}
            </motion.div>
            <p className={cn('hidden font-serif text-xl font-semibold tracking-tight lg:block', accentText)}>
              ASTAR <span className="text-muted-foreground">| أبو أنس</span>
            </p>
            <CardTitle className="pt-1 text-2xl">
              {isLogin ? 'أهلًا بيكي من جديد' : 'إنشاء حساب جديد'}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {isLogin
                ? 'سجلي الدخول عشان تطلبي بسرعة وتتابعي طلباتك'
                : 'اعملي حسابك في دقيقة واطلبي والدفع عند الاستلام'}
            </p>
          </CardHeader>
          <CardContent className="px-6 pb-8 pt-4 sm:px-8">
            {/* Animated login/register switch */}
            <div
              role="tablist"
              aria-label="تسجيل الدخول أو إنشاء حساب"
              className={cn(
                'relative mb-6 grid grid-cols-2 rounded-full p-1',
                winter ? 'bg-sky-100/80 dark:bg-sky-900/40' : 'bg-[#8a5a5a]/10 dark:bg-[#8a5a5a]/20',
              )}
            >
              <motion.span
                aria-hidden
                className={cn(
                  'absolute inset-y-1 w-[calc(50%-4px)] rounded-full shadow-sm',
                  winter ? 'bg-white dark:bg-sky-800' : 'bg-white dark:bg-background',
                )}
                animate={{ insetInlineStart: isLogin ? 4 : 'calc(50% + 0px)' }}
                transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
              />
              {([
                { login: true, label: 'تسجيل الدخول' },
                { login: false, label: 'حساب جديد' },
              ] as const).map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={isLogin === tab.login}
                  disabled={loading}
                  onClick={() => { setIsLogin(tab.login); setError('') }}
                  className={cn(
                    'relative z-10 h-11 rounded-full text-sm font-semibold transition-colors',
                    isLogin === tab.login
                      ? winter ? 'text-sky-800 dark:text-white' : 'text-[#8a5a5a] dark:text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {error && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
            <AnimatePresence mode="wait" initial={false}>
            <motion.form
              key={isLogin ? 'login' : 'register'}
              onSubmit={handleSubmit}
              className="space-y-4"
              initial={reduceMotion ? false : { opacity: 0, x: isLogin ? -14 : 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: isLogin ? 14 : -14 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {!isLogin && (
                <>
                  <div className="space-y-2">
                    <label htmlFor="auth-name" className="text-sm font-medium">الاسم الكامل</label>
                    <div className={fieldWrapClass}>
                      <User className={iconClass} aria-hidden />
                      <Input
                        id="auth-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="أدخلي اسمك"
                        autoComplete="name"
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="auth-phone" className="text-sm font-medium">رقم الهاتف</label>
                    <div className={fieldWrapClass}>
                      <Phone className={iconClass} aria-hidden />
                      <Input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01xxxxxxxxx"
                        autoComplete="tel"
                        inputMode="tel"
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}
              <div className="space-y-2">
                <label htmlFor="auth-email" className="text-sm font-medium">البريد الإلكتروني</label>
                <div className={fieldWrapClass}>
                  <Mail className={iconClass} aria-hidden />
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    autoComplete="email"
                    inputMode="email"
                    dir="ltr"
                    required
                    className={cn(inputClass, 'text-left')}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="auth-password" className="text-sm font-medium">كلمة المرور</label>
                <div className={fieldWrapClass}>
                  <Lock className={iconClass} aria-hidden />
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    required
                    className={cn(inputClass, 'pe-12')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              {isLogin && (
                <div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="link"
                      onClick={() => setShowForgotHelp((v) => !v)}
                      aria-expanded={showForgotHelp}
                      className={cn('h-auto p-0 text-sm font-semibold', accentText)}
                    >
                      نسيت كلمة المرور؟
                    </Button>
                  </div>
                  {showForgotHelp && (
                    <motion.div
                      initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 space-y-3 rounded-xl bg-secondary/50 p-4 text-sm"
                    >
                      <p className="text-muted-foreground">
                        استعادة كلمة المرور تتم عبر واتساب: ابعتي لنا رسالة وسنرسل لكِ رابطًا آمنًا
                        لتعيين كلمة مرور جديدة.
                      </p>
                      {forgotPasswordWhatsAppUrl(settings.site_whatsapp, { email, phone }) ? (
                        <Button
                          asChild
                          className="h-11 w-full rounded-xl bg-[#25d366] font-semibold text-white hover:bg-[#1eb85a]"
                        >
                          <a
                            href={forgotPasswordWhatsAppUrl(settings.site_whatsapp, { email, phone })}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MessageCircle className="h-5 w-5" aria-hidden />
                            طلب رابط الاستعادة عبر واتساب
                          </a>
                        </Button>
                      ) : (
                        <p className="text-destructive">
                          رقم واتساب المتجر غير متاح حاليًا. تواصلي معنا من صفحة اتصل بنا.
                        </p>
                      )}
                    </motion.div>
                  )}
                </div>
              )}
              <motion.div whileTap={reduceMotion ? undefined : { scale: 0.98 }}>
                <Button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    'group relative h-12 w-full overflow-hidden rounded-xl text-base font-semibold transition-all hover:shadow-lg',
                    winter
                      ? 'bg-gradient-to-l from-[#123a5f] to-[#2e6ea6] text-white hover:shadow-sky-300/40'
                      : 'bg-gradient-to-l from-[#8a5a5a] to-[#b98a8a] text-white hover:shadow-[#b98a8a]/40',
                  )}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 w-1/3 -translate-x-[220%] bg-gradient-to-l from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[320%] motion-reduce:hidden"
                  />
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                      {isLogin ? 'جاري تسجيل الدخول...' : 'جاري إنشاء الحساب...'}
                    </>
                  ) : isLogin ? 'تسجيل الدخول' : 'إنشاء الحساب'}
                </Button>
              </motion.div>
            </motion.form>
            </AnimatePresence>
            {/* Benefit mini-cards (mobile/tablet; desktop shows them in the showcase panel) */}
            <AuthBenefitCards winter={winter} compact className="mt-6 lg:hidden" />
            <Separator className="my-6" />
            <div className="text-center text-sm">
              <span className="text-muted-foreground">
                {isLogin ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}
              </span>{' '}
              <Button
                type="button"
                variant="link"
                onClick={() => { setIsLogin(!isLogin); setError('') }}
                disabled={loading}
                className={cn('h-auto p-0 text-sm font-semibold', accentText)}
              >
                {isLogin ? 'إنشاء حساب' : 'تسجيل الدخول'}
              </Button>
            </div>
          </CardContent>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}

// Profile Page Component
function ProfilePage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const { user, isAuthenticated, logout } = useSession()

  React.useEffect(() => {
    if (!isAuthenticated) {
      navigateTo('login')
    }
  }, [isAuthenticated, navigateTo])

  if (!user) return null

  return <UserProfile />
}

// Orders Page Component
function OrdersPage({ navigateTo }: { navigateTo: (view: ViewType, params?: Record<string, string>) => void }) {
  const session = useSession()
  const { isAuthenticated } = session
  const [orders, setOrders] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!isAuthenticated) {
      navigateTo('login')
    } else {
      fetchOrders()
    }
  }, [isAuthenticated, navigateTo])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/orders', {
        credentials: 'include',
      })
      
      if (response.ok) {
        const data = await response.json()
        setOrders(data || [])
      }
    } catch (error) {
      console.error('Error fetching orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const statusConfig = {
    pending: { label: 'معلق', color: 'bg-amber-100 text-amber-700' },
    processing: { label: 'قيد التنفيذ', color: 'bg-blue-100 text-blue-700' },
    shipped: { label: 'تم الشحن', color: 'bg-violet-100 text-violet-700' },
    delivered: { label: 'تم التسليم', color: 'bg-emerald-100 text-emerald-700' },
    cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700' },
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-pulse text-muted-foreground">جاري التحميل...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigateTo('home')} className="hover:text-primary transition-colors">
          <HomeIcon className="h-4 w-4" />
        </button>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">طلباتي</span>
      </nav>

      <h1 className="text-3xl font-bold text-foreground mb-8">طلباتي</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="h-12 w-12 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">لا توجد طلبات</h2>
          <p className="text-muted-foreground mb-6">لم تقومي بأي طلبات بعد</p>
          <Button onClick={() => navigateTo('shop')}>
            تسوقي الآن
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold text-primary">#{order.orderNumber}</span>
                      <Badge className={statusConfig[order.status as keyof typeof statusConfig]?.color || 'bg-gray-100 text-gray-700'}>
                        {statusConfig[order.status as keyof typeof statusConfig]?.label || order.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString('ar-SA', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {order.items?.map((i: any) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ''} × ${i.quantity}`).join('، ')}
                    </p>
                  </div>
                  <div className="text-left md:text-right">
                    <p className="font-semibold text-lg">{order.total?.toLocaleString()} ج.م</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// Main Page Export
//
// ThemeProvider + LanguageProvider are ALREADY provided once in app/layout.tsx.
// Re-wrapping them here mounted a second next-themes provider and a second
// I18n/ThemeColorApplier, which raced each other writing to
// document.documentElement / document.body and double-fetched /api/settings,
// causing extra re-mounts. Removed here so there is a single source of truth.
//
// AppContent calls useSearchParams(), which REQUIRES a <Suspense> boundary in
// the App Router; without it the route de-opts to client-side rendering and can
// hydrate inconsistently (needs a refresh to settle). The boundary fixes that.
export default function Storefront() {
  return (
    <React.Suspense fallback={null}>
      <AppContent />
    </React.Suspense>
  )
}
