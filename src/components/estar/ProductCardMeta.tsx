'use client'

import { MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { sortSizes } from '@/lib/sizes'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { whatsappOrderHref } from '@/lib/site-content'

interface VariantLike {
  size?: string | null
  quantity: number
  available?: boolean
}

/** Small size letters row for product cards; out-of-stock sizes muted + struck. */
export function CardSizesRow({ variants }: { variants?: VariantLike[] }) {
  if (!variants || variants.length === 0) return null
  const stock = new Map<string, number>()
  variants.forEach((v) => {
    if (v.size) stock.set(v.size, (stock.get(v.size) ?? 0) + (v.available === false ? 0 : (v.quantity ?? 0)))
  })
  const sizes = sortSizes(Array.from(stock.keys()))
  if (sizes.length === 0) return null
  const shown = sizes.slice(0, 5)
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1" aria-label="المقاسات المتاحة">
      {shown.map((size) => {
        const soldOut = (stock.get(size) ?? 0) <= 0
        return (
          <span
            key={size}
            title={soldOut ? `${size} — نفدت الكمية` : size}
            aria-label={soldOut ? `مقاس ${size} نفدت الكمية` : `مقاس ${size}`}
            className={cn(
              'rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none',
              soldOut
                ? 'soldout-slash soldout-slash--card border-border bg-muted text-muted-foreground'
                : 'border-border bg-secondary text-secondary-foreground'
            )}
          >
            {size}
          </span>
        )
      })}
      {sizes.length > shown.length && (
        <span className="text-[11px] text-muted-foreground">+{sizes.length - shown.length}</span>
      )}
    </div>
  )
}

/** Quick WhatsApp order button for product cards. */
export function CardWhatsAppButton({
  productName,
  price,
  className,
  soldOut = false,
}: {
  productName: string
  price: number
  className?: string
  soldOut?: boolean
}) {
  const { settings } = useSiteSettings()
  const digits = (settings.site_whatsapp || '').replace(/\D/g, '')
  if (!digits) return null
  // Admin-editable template; colour/size/quantity lines drop out here
  // because the card doesn't know the chosen variant yet.
  const href = whatsappOrderHref(settings.site_whatsapp, settings.whatsapp_order_message_ar, {
    product: productName,
    price,
  })
  return (
    <a
      href={soldOut ? undefined : href}
      aria-disabled={soldOut}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => { e.stopPropagation(); if (soldOut) e.preventDefault() }}
      aria-label={`اطلبي ${productName} واتساب`}
      className={cn(
        'mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-green-600/40 text-sm font-medium text-green-700 transition-colors hover:bg-green-50 hover:text-green-800', soldOut && 'pointer-events-none opacity-50',
        className
      )}
    >
      <MessageCircle className="h-4 w-4" />
      {soldOut ? 'غير متوفر' : 'اطلبي واتساب'}
    </a>
  )
}
