'use client'

import { useEffect, useMemo, useState } from 'react'
import { SmartImage } from './SmartImage'
import { useLanguage } from '@/lib/i18n'
import { productNames } from '@/lib/product-name'
import Link from 'next/link'
import { Check, ChevronLeft, Heart, MessageCircle, Minus, Plus, RotateCcw, ShieldCheck, ShoppingCart, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { getProductColorHex, isLightColor } from '@/lib/colors'
import { useCartStore, useWishlistStore, type Product } from '@/store'
import { Header } from './Header'
import { Footer } from './Footer'
import { ReviewList } from './ReviewList'
import { RelatedProducts } from './RelatedProducts'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { whatsappOrderHref as buildWhatsAppOrderHref } from '@/lib/site-content'
import { useSession } from '@/hooks/useSession'

const egpFormatter = new Intl.NumberFormat('ar-EG-u-nu-latn')
const formatPrice = (value: number): string => egpFormatter.format(value)

export interface ProductDetailData {
  id: string
  nameEn: string
  nameAr: string
  slug: string
  descriptionEn: string
  descriptionAr: string
  price: number
  comparePrice: number | null
  sku: string
  barcode: string | null
  quantity: number
  weight: number | null
  images: { id: string; url: string; alt: string | null; color: string | null }[]
  variants: {
    id: string
    name: string
    color: string | null
    colorHex: string | null
    size: string | null
    price: number | null
    quantity: number
    available?: boolean
  }[]
  category: { id: string; nameEn: string; nameAr: string; slug: string } | null
}

interface ProductDetailProps {
  product: ProductDetailData
}

/**
 * Client wrapper for the server-rendered /product/<slug> page.
 * All text and images are in the server HTML; this only adds cart, wishlist
 * and variant selection.
 */
export function ProductDetail({ product }: ProductDetailProps) {
  const { settings } = useSiteSettings()
  const { language } = useLanguage()
  const names = productNames(product, language)
  const { user } = useSession()
  const reviewsEnabled = settings.enable_reviews !== 'false'
  const wishlistEnabled = settings.enable_wishlist !== 'false'
  const { addItem } = useCartStore()
  const { addItem: addToWishlist, removeItem: removeFromWishlist, isInWishlist } = useWishlistStore()

  const [selectedImage, setSelectedImage] = useState(0)
  const initialVariant =
    product.variants.find((v) => v.available !== false && v.quantity > 0) ?? product.variants[0]
  const [selectedColor, setSelectedColor] = useState<string | null>(initialVariant?.color ?? null)
  const [selectedSize, setSelectedSize] = useState<string | null>(initialVariant?.size ?? null)
  const [quantity, setQuantity] = useState(1)

  // Images that belong to the selected colour. Fallback order: the colour's own
  // images, then the shared (untagged) images, then everything.
  const gallery = useMemo(() => {
    const all = product.images
    if (!selectedColor) return all
    const own = all.filter((img) => img.color === selectedColor)
    const shared = all.filter((img) => !img.color)
    const merged = [...own, ...shared]
    return merged.length > 0 ? merged : all
  }, [product.images, selectedColor])

  const safeSelectedImage = selectedImage < gallery.length ? selectedImage : 0

  const colors = useMemo(() => {
    const map = new Map<string, string>()
    for (const v of product.variants) {
      if (v.color && !map.has(v.color)) map.set(v.color, getProductColorHex(v))
    }
    return Array.from(map.entries())
  }, [product.variants])

  const sizes = useMemo(() => {
    const set = new Set<string>()
    for (const v of product.variants) {
      if (v.size && (!selectedColor || v.color === selectedColor)) set.add(v.size)
    }
    // Same size ordering as ProductDetails (?view=product): XS → 5XL,
    // unknown sizes last in their original order.
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL']
    return Array.from(set).sort((a, b) => {
      const ia = order.indexOf(a.toUpperCase())
      const ib = order.indexOf(b.toUpperCase())
      if (ia === -1 && ib === -1) return 0
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
  }, [product.variants, selectedColor])

  const variant = useMemo(
    () =>
      // Exact colour x size match only — never silently sell another variant.
      product.variants.find(
        (v) => (v.color ?? null) === selectedColor && (v.size ?? null) === selectedSize
      ) ?? null,
    [product.variants, selectedColor, selectedSize]
  )

  const currentPrice = variant?.price ?? product.price
  const stock = variant ? variant.quantity : product.quantity
  const inStock = !!variant && variant.available !== false && stock > 0
  const wished = isInWishlist(product.id)

  const cartProduct: Product = {
    id: product.id,
    nameEn: product.nameEn,
    nameAr: product.nameAr,
    slug: product.slug,
    descriptionEn: product.descriptionEn,
    descriptionAr: product.descriptionAr,
    price: currentPrice,
    comparePrice: product.comparePrice,
    sku: product.sku,
    quantity: product.quantity,
    categoryId: product.category?.id || '',
    images: product.images.map((img) => ({ id: img.id, url: img.url, alt: img.alt })),
    variants: product.variants,
    category: product.category
      ? { id: product.category.id, nameEn: product.category.nameEn, nameAr: product.category.nameAr }
      : undefined,
    featured: false,
    active: true,
  }

  const handleAddToCart = () => {
    if (!inStock) return
    addItem(cartProduct, variant?.id ?? null, quantity)
  }

  const handleWishlist = () => {
    if (wished) removeFromWishlist(product.id)
    else addToWishlist(cartProduct)
  }

  // Same WhatsApp order path as ProductDetails (?view=product):
  // prefilled with product / colour / size / quantity, cash on delivery.
  const whatsappOrderHref = buildWhatsAppOrderHref(
    settings.site_whatsapp,
    settings.whatsapp_order_message_ar,
    {
      product: product.nameAr || product.nameEn,
      price: currentPrice,
      color: selectedColor,
      size: selectedSize,
      quantity,
    },
  )

  return (
    <div className="flex min-h-screen flex-col bg-background dark:bg-transparent">
      <Header />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="مسار التنقل" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary">الرئيسية</Link>
          <ChevronLeft className="h-3 w-3" />
          <Link href="/?view=shop" className="hover:text-primary">المتجر</Link>
          {product.category && (
            <>
              <ChevronLeft className="h-3 w-3" />
              <Link
                href={`/?view=shop&category=${product.category.slug}`}
                className="hover:text-primary"
              >
                {product.category.nameAr}
              </Link>
            </>
          )}
          <ChevronLeft className="h-3 w-3" />
          <span className="text-foreground">{names.primary}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-secondary">
              {gallery[safeSelectedImage]?.url ? (
                <SmartImage
                  src={gallery[safeSelectedImage].url}
                  alt={gallery[safeSelectedImage].alt || product.nameAr}
                  fill
                  priority
                  fetchPriority="high"
                  quality={85}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : null}
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto">
                {gallery.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    aria-label={`صورة ${i + 1}`}
                    className={cn(
                      'relative h-20 w-20 flex-none overflow-hidden rounded-lg border-2 bg-secondary',
                      i === safeSelectedImage ? 'border-primary' : 'border-transparent'
                    )}
                  >
                    <SmartImage src={img.url} alt={img.alt || product.nameAr} fill sizes="80px" quality={60} className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{names.primary}</h1>
            {names.secondary && <p className="mt-1 text-muted-foreground" dir={language === 'ar' ? 'ltr' : 'rtl'}>{names.secondary}</p>}

            <div className="relative z-10 mt-4 flex flex-wrap items-center gap-3">
              <span className="text-2xl font-bold text-primary">
                {formatPrice(currentPrice)} ج.م
              </span>
              {product.comparePrice && product.comparePrice > currentPrice && (
                <>
                  <span className="text-lg text-muted-foreground line-through">
                    {formatPrice(product.comparePrice)} ج.م
                  </span>
                  <span className="rounded-md bg-primary/15 px-2 py-1 text-sm text-primary">
                    وفر {formatPrice(product.comparePrice - currentPrice)} ج.م
                  </span>
                </>
              )}
            </div>

            <p className={cn('mt-2 text-sm', inStock ? 'text-green-600' : 'text-destructive')}>
              {inStock ? `متوفر (${stock} قطعة)` : 'غير متوفر حالياً'}
            </p>

            <Separator className="my-6" />

            {colors.length > 0 && (
              <div className="mb-5">
                <h2 className="mb-2 font-medium">اللون{selectedColor ? `: ${selectedColor}` : ''}</h2>
                <div className="flex flex-wrap gap-3">
                  {colors.map(([name, hex]) => {
                    const colorSoldOut = !product.variants.some(v => v.color === name && v.available !== false && v.quantity > 0)
                    return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(name)
                        setSelectedImage(0)
                        const exact = product.variants.find(v => v.color === name && v.size === selectedSize && v.available !== false && v.quantity > 0)
                        if (!exact) {
                          const first = product.variants.find(v => v.color === name && v.available !== false && v.quantity > 0)
                            || product.variants.find(v => v.color === name)
                          if (first) setSelectedSize(first.size)
                        }
                      }}
                      title={colorSoldOut ? `${name} — نفدت الكمية` : name}
                      aria-label={colorSoldOut ? `لون ${name} نفدت الكمية` : name}
                      className={cn(
                        'color-swatch relative h-11 w-11 rounded-full shadow-sm', colorSoldOut && 'soldout-swatch',
                        selectedColor === name ? 'ring-2 ring-primary ring-offset-2' : 'hover:scale-105'
                      )}
                      style={{
                        backgroundColor: hex,
                        border: isLightColor(hex) ? '2px solid rgba(122, 90, 62, 0.65)' : '2px solid rgba(0, 0, 0, 0.18)',
                      }}
                    >
                      {selectedColor === name && (
                        <Check className={cn('absolute inset-0 m-auto h-4 w-4', isLightColor(hex) ? 'text-foreground' : 'text-white')} />
                      )}
                    </button>
                    )
                  })}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="mb-5">
                <h2 className="mb-2 font-medium">المقاس</h2>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => {
                    const sizeStock = product.variants
                      .filter((v) => v.size === size && (!selectedColor || v.color === selectedColor) && v.available !== false)
                      .reduce((sum, v) => sum + (v.quantity ?? 0), 0)
                    const soldOut = sizeStock <= 0
                    return (
                      <Button
                        key={size}
                        type="button"
                        variant={selectedSize === size ? 'default' : 'outline'}
                        disabled={soldOut}
                        onClick={() => setSelectedSize(size)}
                        title={soldOut ? `${size} — نفدت الكمية` : size}
                        aria-label={soldOut ? `مقاس ${size} نفدت الكمية` : `مقاس ${size}`}
                        className={cn('h-11 min-w-14 font-medium', soldOut && 'soldout-slash')}
                      >
                        {size}
                      </Button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="mb-6 flex items-center gap-3">
              <div className="flex items-center rounded-lg border">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="تقليل"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  className="h-9 w-14 rounded-none border-0 text-center"
                  value={quantity}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10)
                    if (!Number.isNaN(n)) setQuantity(Math.min(Math.max(1, n), Math.max(1, stock || 1)))
                  }}
                  inputMode="numeric"
                  aria-label="الكمية"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stock || 1), q + 1))}
                  aria-label="زيادة"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <Button type="button" className="flex-1" onClick={handleAddToCart} disabled={!inStock}>
                <ShoppingCart className="ml-2 h-4 w-4" />
                أضيفي إلى السلة
              </Button>

              {wishlistEnabled && (
                <Button type="button" variant="outline" size="icon" onClick={handleWishlist} aria-label="المفضلة">
                  <Heart className={cn('h-5 w-5', wished && 'fill-destructive text-destructive')} />
                </Button>
              )}
            </div>

            {/* WhatsApp order: prefilled with product / colour / size */}
            <Button
              asChild
              variant="outline"
              className="mb-6 h-12 w-full border-green-600/40 text-green-700 hover:bg-green-50 hover:text-green-800"
            >
              <a href={inStock ? whatsappOrderHref : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!inStock} onClick={(e) => { if (!inStock) e.preventDefault() }} className={!inStock ? "pointer-events-none opacity-50" : undefined}>
                <MessageCircle className="ml-2 h-5 w-5" />
                اطلبي واتساب - الدفع عند الاستلام
              </a>
            </Button>

            {/* Same corrected trust wording as ProductDetails (?view=product) */}
            <div className="space-y-2 rounded-xl bg-secondary/50 p-4 text-sm">
              <p className="flex items-center gap-2"><Truck className="h-4 w-4" /> توصيل الإسكندرية 50 ج.م، وشحن المحافظات عند تأكيد الطلب</p>
              <p className="flex items-center gap-2"><RotateCcw className="h-4 w-4" /> إرجاع واستبدال خلال 14 يومًا من الشراء: تواصلي معنا واتساب</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> الدفع عند الاستلام، من غير دفع مقدم</p>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">رقم المنتج: {product.sku}</p>
          </div>
        </div>

        {/* Description: server-rendered text */}
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">التفاصيل</h2>
          <div className="whitespace-pre-line leading-8 text-foreground/90">
            {product.descriptionAr || product.descriptionEn || 'لا يوجد وصف لهذا المنتج.'}
          </div>
          {product.descriptionEn && product.descriptionAr && (
            <details className="mt-4 text-sm text-muted-foreground">
              <summary className="cursor-pointer">Description in English</summary>
              <p className="mt-2 whitespace-pre-line">{product.descriptionEn}</p>
            </details>
          )}
        </section>

        {/* Product comments/reviews (admin toggle: enable_reviews) */}
        {reviewsEnabled && (
          <section className="mt-12">
            <h2 className="mb-4 text-xl font-bold">تقييمات وتعليقات العميلات</h2>
            <ReviewList productId={product.id} userId={user?.id} />
          </section>
        )}
      </div>

      {/* Product suggestions (admin toggle: enable_related_products) */}
      <RelatedProducts
        categoryId={product.category?.id}
        currentProductId={product.id}
        limit={4}
      />
      <Footer />

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <div className="text-lg font-bold leading-tight text-primary">{formatPrice(currentPrice)} ج.م</div>
            <div className="text-[11px] leading-tight text-muted-foreground">الدفع عند الاستلام</div>
          </div>
          <Button type="button" className="h-12 flex-1" onClick={handleAddToCart} disabled={!inStock}>
            <ShoppingCart className="ml-2 h-4 w-4" />
            {inStock ? 'أضيفي للسلة' : 'غير متوفر'}
          </Button>
          <Button asChild variant="outline" className="h-12 shrink-0 border-green-600/40 px-4 text-green-700 hover:bg-green-50 hover:text-green-800">
            <a href={inStock ? whatsappOrderHref : undefined} target="_blank" rel="noopener noreferrer" aria-label="اطلبي واتساب" aria-disabled={!inStock} onClick={(e) => { if (!inStock) e.preventDefault() }} className={!inStock ? "pointer-events-none opacity-50" : undefined}>
              <MessageCircle className="h-5 w-5" />
              واتساب
            </a>
          </Button>
        </div>
      </div>
      <div className="h-24 md:hidden" aria-hidden="true" />
    </div>
  )
}
