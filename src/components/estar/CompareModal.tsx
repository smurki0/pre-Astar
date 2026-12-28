'use client'

import { Fragment, useState } from 'react'
import { SmartImage } from './SmartImage'
import { CardWhatsAppButton } from './ProductCardMeta'
import {
  X, Trash2, Check, Package, ShoppingBag, Eye, Scale, MoveHorizontal,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useCompareStore, useCartStore, type Product } from '@/store'
import { cn } from '@/lib/utils'
import { getProductColorHex } from '@/lib/colors'
import { sortSizes } from '@/lib/sizes'
import { useLanguage } from '@/lib/i18n'
import { productNames } from '@/lib/product-name'

interface CompareModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const fmt = (n: number) => n.toLocaleString('en-US')

function uniqueColors(product: Product) {
  const map = new Map<string, { hex: string; inStock: boolean }>()
  ;(product.variants ?? []).forEach((v) => {
    if (!v.color) return
    const prev = map.get(v.color)
    map.set(v.color, {
      hex: getProductColorHex(v),
      inStock: (prev?.inStock ?? false) || (v.quantity ?? 0) > 0,
    })
  })
  return Array.from(map.entries())
}

function uniqueSizes(product: Product) {
  const stock = new Map<string, number>()
  ;(product.variants ?? []).forEach((v) => {
    if (v.size) stock.set(v.size, (stock.get(v.size) ?? 0) + (v.quantity ?? 0))
  })
  return sortSizes(Array.from(stock.keys())).map((size) => ({
    size,
    inStock: (stock.get(size) ?? 0) > 0,
  }))
}

function discountOf(product: Product) {
  if (product.comparePrice && product.comparePrice > product.price) {
    return Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
  }
  return 0
}

function stockOf(product: Product) {
  const variantStock = (product.variants ?? []).reduce((s, v) => s + (v.quantity ?? 0), 0)
  return variantStock > 0 ? variantStock : product.quantity ?? 0
}

export function CompareModal({ open, onOpenChange }: CompareModalProps) {
  const { items, removeItem, clearCompare } = useCompareStore()
  const addToCart = useCartStore((s) => s.addItem)
  const { language } = useLanguage()
  const [addedId, setAddedId] = useState<string | null>(null)
  const ar = language === 'ar'

  const bestPrice = items.length > 1 ? Math.min(...items.map((i) => i.product.price)) : null
  const n = items.length

  const handleAdd = (product: Product) => {
    const variant = (product.variants ?? []).find((v) => (v.quantity ?? 0) > 0)
    addToCart(product, variant?.id ?? null, 1)
    setAddedId(product.id)
    window.setTimeout(() => setAddedId((id) => (id === product.id ? null : id)), 1800)
  }

  const header = (
    <DialogHeader className="shrink-0 border-b border-border/70 bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Scale className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 text-start">
          <DialogTitle className="text-base font-bold leading-tight sm:text-xl">
            {ar ? 'مقارنة المنتجات' : 'Compare Products'}
            {n > 0 && <span className="text-muted-foreground"> ({n}/4)</span>}
          </DialogTitle>
          <p className="truncate text-xs text-muted-foreground">
            {n === 0
              ? ar ? 'ضيفي منتجات عشان تقارني بينهم' : 'Add products to compare them'
              : n === 1
                ? ar ? 'ضيفي منتج تاني عشان المقارنة تبقى مفيدة' : 'Add another product to compare'
                : ar ? 'قارني السعر والألوان والمقاسات والتوفر' : 'Compare price, colours, sizes and stock'}
          </p>
        </div>
        {n > 0 && (
          <Button
            variant="ghost" size="sm" onClick={clearCompare}
            className="h-10 shrink-0 rounded-full px-2 text-destructive hover:bg-destructive/10 hover:text-destructive sm:px-3"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">{ar ? 'مسح الكل' : 'Clear all'}</span>
          </Button>
        )}
        <Button
          variant="ghost" size="icon" onClick={() => onOpenChange(false)}
          aria-label={ar ? 'إغلاق المقارنة' : 'Close comparison'}
          className="h-10 w-10 shrink-0 rounded-full"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
    </DialogHeader>
  )

  if (n === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-md flex-col gap-0 overflow-hidden rounded-3xl p-0"
        >
          {header}
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Package className="h-9 w-9" />
            </span>
            <p className="font-semibold">{ar ? 'لسه ما ضفتيش منتجات للمقارنة' : 'No products to compare yet'}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {ar
                ? 'دوسي علامة المقارنة على أي منتج، وتقدري تقارني لحد 4 منتجات جنب بعض.'
                : 'Tap the compare icon on any product — compare up to 4 side by side.'}
            </p>
            <Button className="mt-6 h-11 rounded-full px-8" onClick={() => onOpenChange(false)}>
              {ar ? 'تصفحي المنتجات' : 'Browse products'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  const labelCell =
    'sticky start-0 z-20 flex items-center border-b border-e border-border/60 bg-muted/95 px-2.5 py-3 text-[13px] font-semibold backdrop-blur sm:px-4 sm:text-sm'
  const valueCell = 'border-b border-border/60 px-3 py-3 text-center sm:px-4'

  const rows: { label: string; render: (p: Product) => React.ReactNode }[] = [
    {
      label: ar ? 'السعر' : 'Price',
      render: (p) => (
        <div className={cn('rounded-2xl px-2 py-2', bestPrice !== null && p.price === bestPrice && 'bg-primary/10 ring-1 ring-primary/40')}>
          <p className="text-lg font-extrabold leading-tight text-primary sm:text-xl">{fmt(p.price)} {ar ? 'جنيه' : 'EGP'}</p>
          {p.comparePrice && p.comparePrice > p.price && (
            <p className="text-xs text-muted-foreground line-through">{fmt(p.comparePrice)} {ar ? 'جنيه' : 'EGP'}</p>
          )}
          {bestPrice !== null && p.price === bestPrice && (
            <Badge className="mt-1.5 rounded-full">{ar ? 'أقل سعر' : 'Lowest price'}</Badge>
          )}
        </div>
      ),
    },
    {
      label: ar ? 'الخصم' : 'Discount',
      render: (p) => discountOf(p) > 0
        ? <Badge className="discount-badge rounded-full px-2.5 py-1 text-sm font-bold">-{discountOf(p)}%</Badge>
        : <span className="text-muted-foreground">—</span>,
    },
    {
      label: ar ? 'التصنيف' : 'Category',
      render: (p) => (
        <span className="text-sm font-medium">
          {(ar ? p.category?.nameAr : p.category?.nameEn) || p.category?.nameAr || '—'}
        </span>
      ),
    },
    {
      label: ar ? 'الألوان' : 'Colours',
      render: (p) => {
        const colors = uniqueColors(p)
        if (!colors.length) return <span className="text-muted-foreground">—</span>
        return (
          <div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {colors.map(([name, { hex, inStock }]) => (
                <span
                  key={name}
                  title={inStock ? name : `${name} — ${ar ? 'نفدت الكمية' : 'sold out'}`}
                  aria-label={inStock ? name : `${name} ${ar ? 'نفدت الكمية' : 'sold out'}`}
                  className={cn(
                    'color-swatch relative h-7 w-7 rounded-full border border-black/15 shadow-sm ring-1 ring-black/10 dark:border-white/35 dark:ring-white/25',
                    !inStock && 'soldout-swatch opacity-60'
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{colors.map(([name]) => name).join('، ')}</p>
          </div>
        )
      },
    },
    {
      label: ar ? 'المقاسات' : 'Sizes',
      render: (p) => {
        const sizes = uniqueSizes(p)
        if (!sizes.length) return <span className="text-muted-foreground">{ar ? 'مقاس واحد' : 'One size'}</span>
        return (
          <div className="flex flex-wrap justify-center gap-1.5">
            {sizes.map(({ size, inStock }) => (
              <span
                key={size}
                className={cn(
                  'rounded-lg border px-2 py-1 text-xs font-semibold',
                  inStock
                    ? 'border-border bg-secondary text-secondary-foreground'
                    : 'soldout-slash soldout-slash--card border-border bg-muted text-muted-foreground'
                )}
              >
                {size}
              </span>
            ))}
          </div>
        )
      },
    },
    {
      label: ar ? 'التوفر' : 'Availability',
      render: (p) => stockOf(p) > 0 ? (
        <Badge variant="secondary" className="rounded-full px-2.5 py-1">
          <Check className="me-1 h-3.5 w-3.5" />
          {ar ? `متوفر (${stockOf(p)})` : `In stock (${stockOf(p)})`}
        </Badge>
      ) : (
        <Badge variant="destructive" className="rounded-full px-2.5 py-1">{ar ? 'غير متوفر' : 'Out of stock'}</Badge>
      ),
    },
    {
      label: ar ? 'الوصف' : 'Description',
      render: (p) => (
        <p className="line-clamp-5 text-start text-[13px] leading-relaxed text-muted-foreground">
          {(ar ? p.descriptionAr : p.descriptionEn) || p.descriptionAr || '—'}
        </p>
      ),
    },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[100dvh] w-[100vw] max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-6xl sm:rounded-3xl"
      >
        {header}

        {n > 2 && (
          <p className="flex shrink-0 items-center justify-center gap-1.5 bg-primary/5 py-1.5 text-xs font-medium text-muted-foreground sm:hidden">
            <MoveHorizontal className="h-3.5 w-3.5" />
            {ar ? 'اسحبي بصوبعك عشان تشوفي باقي المنتجات' : 'Swipe to see the other products'}
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
          <div
            className="grid min-w-full"
            style={{
              gridTemplateColumns: `clamp(82px,17vw,140px) repeat(${n}, minmax(clamp(152px,44vw,252px), 1fr))`,
            }}
          >
            <div className={cn(labelCell, 'top-0 z-30 items-end pb-4')}>{ar ? 'المنتج' : 'Product'}</div>
            {items.map(({ product: p }) => {
              const names = productNames(p, language)
              return (
                <div key={p.id} className="sticky top-0 z-10 border-b border-border/60 bg-background/95 px-3 pb-3 pt-3 backdrop-blur sm:px-4">
                  <div className="relative mx-auto aspect-[3/4] w-full max-w-[190px] overflow-hidden rounded-2xl bg-muted shadow-sm ring-1 ring-border/60">
                    {p.images?.[0]?.url ? (
                      <SmartImage src={p.images[0].url} alt={names.primary} fill sizes="190px" quality={65} className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center">
                        <Package className="h-10 w-10 text-muted-foreground/50" />
                      </span>
                    )}
                    {discountOf(p) > 0 && (
                      <Badge className="discount-badge absolute start-2 top-2 rounded-full font-bold">-{discountOf(p)}%</Badge>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(p.id)}
                      aria-label={`${ar ? 'إزالة' : 'Remove'} ${names.primary}`}
                      className="absolute end-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-destructive shadow ring-1 ring-border backdrop-blur transition hover:bg-destructive hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2.5 line-clamp-2 min-h-10 text-center text-sm font-bold leading-snug">{names.primary}</p>
                  <p className="mt-1 text-center text-base font-extrabold text-primary">
                    {fmt(p.price)} {ar ? 'جنيه' : 'EGP'}
                  </p>
                </div>
              )
            })}

            {rows.map((row, ri) => (
              <Fragment key={row.label}>
                <div className={cn(labelCell, ri % 2 === 1 && 'bg-muted/70')}>
                  {row.label}
                </div>
                {items.map(({ product: p }) => (
                  <div key={`${row.label}-${p.id}`} className={cn(valueCell, ri % 2 === 1 && 'bg-muted/25')}>
                    {row.render(p)}
                  </div>
                ))}
              </Fragment>
            ))}

            <div className={cn(labelCell, 'border-b-0')}>{ar ? 'اطلبي' : 'Order'}</div>
            {items.map(({ product: p }) => {
              const soldOut = stockOf(p) <= 0
              const names = productNames(p, language)
              return (
                <div key={`actions-${p.id}`} className="space-y-2 px-3 py-4 sm:px-4">
                  <Button
                    className="h-11 w-full rounded-full font-semibold"
                    disabled={soldOut}
                    onClick={() => handleAdd(p)}
                  >
                    {addedId === p.id
                      ? <><Check className="me-1.5 h-4 w-4" />{ar ? 'اتضافت للسلة' : 'Added'}</>
                      : <><ShoppingBag className="me-1.5 h-4 w-4" />{soldOut ? (ar ? 'غير متوفر' : 'Out of stock') : (ar ? 'أضيفي للسلة' : 'Add to cart')}</>}
                  </Button>
                  <CardWhatsAppButton
                    productName={names.primary}
                    price={p.price}
                    soldOut={soldOut}
                    className="mt-0 h-11"
                  />
                  <a
                    href={`/product/${p.slug}`}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-sm font-medium text-primary transition hover:bg-primary/10"
                  >
                    <Eye className="h-4 w-4" />
                    {ar ? 'شوفي المنتج' : 'View product'}
                  </a>
                </div>
              )
            })}
          </div>
        </div>

        <div className="shrink-0 border-t border-border/70 bg-background/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <Button variant="outline" className="h-12 w-full rounded-full font-semibold" onClick={() => onOpenChange(false)}>
            {ar ? 'رجوع للتسوق' : 'Back to shopping'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
