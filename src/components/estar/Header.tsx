'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from 'next-themes'
import {
  Search,
  Heart,
  ShoppingCart,
  User,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  Package,
  Settings,
  Shield,
  Home,
  ShoppingBag,
  LayoutGrid,
  Info,
  Phone,
  Snowflake,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useCartStore, useWishlistStore, useUIStore } from '@/store'
import { useSession } from '@/hooks/useSession'
import { useLanguage } from '@/lib/i18n'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { cn } from '@/lib/utils'
import { CartDrawer } from './CartDrawer'
import { AnnouncementBar } from './AnnouncementBar'
import {
  DEFAULT_ANNOUNCEMENT_MESSAGES_AR,
  DEFAULT_ANNOUNCEMENT_MESSAGES_EN,
  announcementIntervalMs,
  resolveAnnouncementMessages,
} from '@/lib/site-content'

const navigationItems = [
  { key: 'nav.home', view: 'home', icon: Home },
  { key: 'nav.shop', view: 'shop', icon: ShoppingBag },
  { key: 'nav.categories', view: 'categories', icon: LayoutGrid },
  { key: 'nav.about', view: 'about', icon: Info },
  { key: 'nav.contact', view: 'contact', icon: Phone },
] as const

export function Header() {
  const { theme, setTheme } = useTheme()
  const { language, toggleLanguage, t, isRTL, dir } = useLanguage()
  const { settings } = useSiteSettings()
  const { items: cartItems, getItemCount } = useCartStore()
  const { items: wishlistItems } = useWishlistStore()

  const { user, isAuthenticated, isAdmin, logout: authLogout } = useSession()
  

  const { isMenuOpen, setMenuOpen } = useUIStore()

  const [mounted, setMounted] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [cartOpen, setCartOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [cartItemCount, setCartItemCount] = React.useState(0)
  const [wishlistCount, setWishlistCount] = React.useState(0)
  const [currentView, setCurrentView] = React.useState('home')
  const winter = settings.winter_theme_enabled === 'true'

  // Track ?view= for active highlighting (desktop + mobile). Read from
  // window.location instead of useSearchParams so Header stays usable on
  // routes without a Suspense boundary (e.g. /product/[slug]); popstate
  // keeps it correct on browser back/forward, clicks update it immediately.
  React.useEffect(() => {
    const syncView = () => {
      const view = new URLSearchParams(window.location.search).get('view')
      // Product pages belong to the shop section for nav highlighting.
      if (view === 'product' || window.location.pathname.startsWith('/product/')) {
        setCurrentView('shop')
      } else {
        setCurrentView(view || 'home')
      }
    }
    syncView()
    window.addEventListener('popstate', syncView)
    return () => window.removeEventListener('popstate', syncView)
  }, [])

  React.useEffect(() => {
    if (isMenuOpen) {
      setCurrentView(new URLSearchParams(window.location.search).get('view') || 'home')
    }
  }, [isMenuOpen])

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Update cart and wishlist counts when items change
  React.useEffect(() => {
    if (mounted) {
      setCartItemCount(getItemCount())
      setWishlistCount(wishlistItems.length)
    }
  }, [mounted, cartItems, wishlistItems, getItemCount])
  
  // Get settings values
  const siteNameEn = settings.site_name_en || 'ASTAR'
  const siteNameAr = settings.site_name_ar || 'أبو أنس'
  const siteLogo = settings.site_logo
  const announcementMessages = resolveAnnouncementMessages(
    language === 'ar' ? settings.announcement_messages_ar : settings.announcement_messages_en,
    language === 'ar' ? settings.announcement_text_ar : settings.announcement_text_en,
    language === 'ar' ? DEFAULT_ANNOUNCEMENT_MESSAGES_AR : DEFAULT_ANNOUNCEMENT_MESSAGES_EN,
  )
  const announcementEnabled = settings.announcement_enabled === 'true'
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // Navigate to search results
      window.location.href = `/?view=shop&search=${encodeURIComponent(searchQuery)}`
    }
  }
  
  const handleLogout = () => {
    authLogout()
  }
  
  const navItems = navigationItems.map((item) => ({
    ...item,
    label: t(item.key) as string,
  }))
  
  return (
    <>
      <header 
        className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
        dir={dir}
      >
        {/* Top banner */}
        {announcementEnabled && announcementMessages.length > 0 && (
          <AnnouncementBar
            messages={announcementMessages}
            intervalMs={announcementIntervalMs(settings.announcement_interval_seconds)}
            isRTL={isRTL}
            winter={settings.winter_theme_enabled === 'true'}
            winterSnow={settings.winter_snow_enabled !== 'false'}
          />
        )}
        
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Mobile Menu Button */}
            <Sheet open={isMenuOpen} onOpenChange={setMenuOpen} modal={false}>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side={isRTL ? 'right' : 'left'}
                dir={dir}
                className={cn(
                  // Comfortable inset on both edges; the sheet primitive has no
                  // padding of its own, so without this the RTL text sat flush
                  // against the right edge. The default close button is
                  // absolute top-4 right-4, which in RTL lands on top of the
                  // title — move it to the opposite (end) side, enlarge its
                  // tap target, and keep it clear of the header text.
                  'w-[300px] max-w-[85vw] sm:w-[350px] overflow-y-auto px-6 pb-8 pt-6 gap-0',
                  '[&>button]:top-5 [&>button]:flex [&>button]:h-10 [&>button]:w-10 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-muted/70 [&>button]:opacity-100 [&>button]:hover:bg-muted',
                  isRTL
                    ? '[&>button]:left-4 [&>button]:right-auto'
                    : '[&>button]:right-4 [&>button]:left-auto',
                  winter && 'bg-gradient-to-b from-sky-50 via-background to-background dark:from-[#2a0a12]',
                )}
              >
                <SheetHeader className="p-0 pe-2 text-start">
                  <SheetTitle className="flex items-center gap-2">
                    {siteLogo ? (
                      <Image src={siteLogo} alt={siteNameEn} width={200} height={40} sizes="200px" className="evening-logo h-8 w-auto object-contain" />
                    ) : (
                      <>
                        <span className={cn('evening-logo font-serif text-2xl', winter ? 'text-sky-700 dark:text-sky-300' : 'text-primary')}>{siteNameEn}</span>
                        <span className="text-lg text-gray-500">{siteNameAr}</span>
                        {winter && <Snowflake className="h-5 w-5 text-sky-500" aria-hidden />}
                      </>
                    )}
                  </SheetTitle>
                  <p className="text-sm text-muted-foreground">
                    {language === 'ar' ? 'عبايات وملابس محتشمة، والدفع عند الاستلام' : 'Modest clothing, cash on delivery'}
                  </p>
                </SheetHeader>
                <nav className="mt-6 flex flex-col gap-1.5" aria-label={language === 'ar' ? 'القائمة الرئيسية' : 'Main menu'}>
                  {navItems.map((item, index) => {
                    const Icon = item.icon
                    const active = currentView === item.view && index === navItems.findIndex((n) => n.view === item.view)
                    return (
                      <motion.div
                        key={item.key}
                        initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.06 }}
                      >
                        <Link
                          href={`/?view=${item.view}`}
                          onClick={() => { setCurrentView(item.view); setMenuOpen(false) }}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition-colors',
                            active
                              ? winter
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'
                                : 'bg-primary/10 text-primary'
                              : 'text-foreground hover:bg-muted/70 hover:text-primary active:bg-muted',
                          )}
                        >
                          <span className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                            active
                              ? winter ? 'bg-sky-200/70 text-sky-700 dark:bg-sky-800/60 dark:text-sky-200' : 'bg-primary/15 text-primary'
                              : 'bg-muted text-muted-foreground',
                          )}>
                            <Icon className="h-4.5 w-4.5" />
                          </span>
                          <span className="flex-1">{item.label}</span>
                          {isRTL
                            ? <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden />
                            : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden />}
                        </Link>
                      </motion.div>
                    )
                  })}
                </nav>

                {/* Mobile User Section */}
                <div className="mt-6 border-t border-border pt-6">
                  {!mounted ? (
                    <div className="flex items-center justify-center py-4">
                      <User className="h-6 w-6 text-muted-foreground" />
                    </div>
                  ) : isAuthenticated ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 px-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <p className="min-w-0 truncate font-medium">{user?.name || user?.email || 'User'}</p>
                      </div>
                      <Button variant="outline" className="min-h-11 w-full justify-start gap-2" asChild>
                        <Link href="/?view=profile" onClick={() => setMenuOpen(false)}>
                          <Settings className="h-4 w-4" />
                          {t('nav.profile')}
                        </Link>
                      </Button>
                      <Button variant="outline" className="min-h-11 w-full justify-start gap-2" asChild>
                        <Link href="/?view=orders" onClick={() => setMenuOpen(false)}>
                          <Package className="h-4 w-4" />
                          {t('nav.orders')}
                        </Link>
                      </Button>
                      {isAdmin && (
                        <Button variant="outline" className="min-h-11 w-full justify-start gap-2 text-primary" asChild>
                          <Link href="/?view=admin&section=dashboard" onClick={() => setMenuOpen(false)}>
                            <Shield className="h-4 w-4" />
                            {t('nav.admin')}
                          </Link>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        className="min-h-11 w-full justify-start gap-2 text-destructive hover:text-destructive"
                        onClick={handleLogout}
                      >
                        <LogOut className="h-4 w-4" />
                        {t('nav.logout')}
                      </Button>
                    </div>
                  ) : (
                    <Button className={cn('min-h-12 w-full text-base', winter && 'bg-sky-700 hover:bg-sky-800')} asChild>
                      <Link href="/?view=login" onClick={() => setMenuOpen(false)}>{t('nav.login')}</Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
            
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="flex items-center gap-2"
              >
                {siteLogo ? (
                  <Image src={siteLogo} alt={siteNameEn} width={200} height={40} sizes="200px" loading="eager" fetchPriority="high" className="evening-logo h-8 md:h-10 w-auto object-contain" />
                ) : (
                  <>
                    <span className="evening-logo font-serif text-2xl md:text-3xl text-primary font-semibold tracking-tight">
                      {siteNameEn}
                    </span>
                    <span className="hidden sm:inline text-lg md:text-xl text-gray-500">
                      {siteNameAr}
                    </span>
                  </>
                )}
              </motion.div>
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const active = currentView === item.view
                return (
                  <Link
                    key={item.key}
                    href={`/?view=${item.view}`}
                    onClick={() => setCurrentView(item.view)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'px-4 py-2 text-sm font-medium transition-colors rounded-md hover:bg-accent/50 hover:text-primary',
                      active
                        ? winter
                          ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'
                          : 'bg-primary/10 text-primary'
                        : 'text-foreground',
                    )}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
            
            {/* Actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Search - Desktop */}
              <AnimatePresence>
                {searchOpen && (
                  <motion.form
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 'auto', opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSearch}
                    className="hidden md:flex items-center overflow-hidden"
                  >
                    <Input
                      type="search"
                      placeholder={t('header.search')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-[200px] lg:w-[280px] h-9 rounded-r-none border-r-0"
                      autoFocus
                    />
                    <Button type="submit" size="icon" variant="outline" className="h-9 rounded-l-none">
                      <Search className="h-4 w-4" />
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
              
              {/* Search Toggle */}
              <Button
                variant="ghost"
                size="icon"
                className="hidden md:flex"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                <span className="sr-only">Toggle search</span>
              </Button>
              
              {/* Mobile Search */}
              <Sheet>
                <SheetTrigger asChild className="md:hidden">
                  <Button variant="ghost" size="icon">
                    <Search className="h-5 w-5" />
                    <span className="sr-only">Search</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="top" className="h-auto">
                  <SheetHeader>
                    <SheetTitle>{t('search.title')}</SheetTitle>
                  </SheetHeader>
                  <form onSubmit={handleSearch} className="mt-4 flex gap-2">
                    <Input
                      type="search"
                      placeholder={t('header.searchPlaceholder')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1"
                    />
                    <Button type="submit">
                      <Search className="h-4 w-4" />
                    </Button>
                  </form>
                </SheetContent>
              </Sheet>
              
              {/* Language Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleLanguage}
                className="text-xs font-semibold"
              >
                {language === 'en' ? 'AR' : 'EN'}
                <span className="sr-only">Toggle language</span>
              </Button>
              
              {/* Theme Toggle */}
              {mounted && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                >
                  {theme === 'dark' ? (
                    <Sun className="h-5 w-5" />
                  ) : (
                    <Moon className="h-5 w-5" />
                  )}
                  <span className="sr-only">Toggle theme</span>
                </Button>
              )}
              
              {/* Wishlist (admin toggle: enable_wishlist) */}
              {settings.enable_wishlist !== 'false' && (
              <Button variant="ghost" size="icon" className="relative" asChild>
                <Link href="/?view=wishlist">
                  <Heart className="h-5 w-5" />
                  {mounted && wishlistCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px]"
                    >
                      {wishlistCount}
                    </Badge>
                  )}
                  <span className="sr-only">{t('nav.wishlist')}</span>
                </Link>
              </Button>
              )}

              {/* Cart */}
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => setCartOpen(true)}
              >
                <ShoppingCart className="h-5 w-5" />
                {mounted && cartItemCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px]"
                  >
                    {cartItemCount}
                  </Badge>
                )}
                <span className="sr-only">{t('nav.cart')}</span>
              </Button>
              
              {/* User Menu - Desktop */}
              <div className="hidden lg:block">
                {!mounted ? (
                  <Button variant="ghost" size="icon">
                    <User className="h-5 w-5" />
                    <span className="sr-only">{t('nav.profile')}</span>
                  </Button>
                ) : isAuthenticated ? (
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <User className="h-5 w-5" />
                        <span className="sr-only">{t('nav.profile')}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align={isRTL ? 'start' : 'end'} className="w-56">
                      <div className="flex items-center justify-start gap-2 p-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium">{user?.name || user?.email}</p>
                        </div>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/?view=profile" className="cursor-pointer">
                          <Settings className="mr-2 h-4 w-4" />
                          {t('nav.profile')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/?view=orders" className="cursor-pointer">
                          <Package className="mr-2 h-4 w-4" />
                          {t('nav.orders')}
                        </Link>
                      </DropdownMenuItem>
                      {user?.role === 'admin' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href="/?view=admin&section=dashboard" className="cursor-pointer text-primary">
                              <Shield className="mr-2 h-4 w-4" />
                              {t('nav.admin')}
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="cursor-pointer text-destructive focus:text-destructive"
                        onClick={handleLogout}
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        {t('nav.logout')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button variant="ghost" asChild>
                    <Link href="/?view=login">
                      <User className="h-5 w-5 mr-1" />
                      <span className="hidden sm:inline">{t('nav.login')}</span>
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      
      {/* Cart Drawer */}
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </>
  )
}
