'use client'

import * as React from 'react'
import Image, { type ImageProps } from 'next/image'
import { cn } from '@/lib/utils'
import { ImageOff } from 'lucide-react'

/**
 * Shared storefront image: next/image (optimizer + srcset) with no pop-in.
 *
 * Product/category/banner URLs come from the database, so we have no
 * per-image blur hash. Instead every image gets:
 *   1. a pulsing skeleton background in the (fixed-aspect) box the caller
 *      already reserves, so there is no layout shift while loading;
 *   2. a generic warm-neutral blur placeholder (data URI below);
 *   3. an opacity fade-in once the real image has loaded.
 *
 * Callers keep control of layout exactly as with <Image fill>: the parent
 * must be `relative` with a fixed aspect/size, and `sizes` must describe the
 * rendered width so the optimizer serves a right-sized file instead of the
 * original upload. Use `priority` only for the LCP image (hero / product
 * main image); everything below the fold stays lazy by default.
 */

// 8x8 warm-neutral gradient, blurred by next/image while the real file loads.
export const BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2U5ZTJkYiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2Q4Y2NjMiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9InVybCgjZykiLz48L3N2Zz4='

// Admins sometimes paste a bare host ("cdn.example.com/img.jpg") as an image
// URL. next/image rejects srcs that are neither absolute URLs nor rooted
// paths, so normalise that one shape instead of crashing the card.
function normaliseSrc(src: ImageProps['src']): ImageProps['src'] {
  if (typeof src !== 'string') return src
  const trimmed = src.trim()
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(trimmed)) return `https://${trimmed}`
  return trimmed
}

export interface SmartImageProps
  extends Omit<ImageProps, 'placeholder' | 'blurDataURL'> {
  /**
   * Fade in on load (default). Turn off when the caller drives opacity
   * itself, e.g. the hover-swap second image on a product card.
   */
  fade?: boolean
  /** Classes for the skeleton wrapper (fill images only). */
  wrapperClassName?: string
}

export function SmartImage({
  fade = true,
  wrapperClassName,
  className,
  src,
  alt,
  fill,
  onError,
  onLoad,
  ...props
}: SmartImageProps) {
  const normalisedSrc = normaliseSrc(src)
  // Track *which* src finished loading so swapping the gallery image (same
  // component, new src) fades the new file in instead of showing it half
  // loaded, while an already-cached src shows immediately.
  const [loadedSrc, setLoadedSrc] = React.useState<string | null>(null)
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const srcKey = typeof normalisedSrc === 'string' ? normalisedSrc : null
  const loaded = srcKey !== null && loadedSrc === srcKey

  const image = (
    <Image
      {...props}
      src={normalisedSrc}
      alt={alt}
      fill={fill}
      placeholder="blur"
      blurDataURL={BLUR_DATA_URL}
      // Cached images can finish before hydration attaches onLoad; the ref
      // catches that case so the fade never leaves an image invisible.
      ref={(node) => {
        if (node?.complete && node.naturalWidth > 0 && srcKey) {
          setLoadedSrc((prev) => (prev === srcKey ? prev : srcKey))
        }
      }}
      onLoad={(event) => {
        if (srcKey) setLoadedSrc(srcKey)
        onLoad?.(event)
      }}
      onError={(event) => {
        if (srcKey) { setLoadedSrc(srcKey); setFailedSrc(srcKey) }
        onError?.(event)
      }}
      className={cn(
        className,
        fade && 'transition-[opacity,transform] duration-500 ease-out',
        fade && (loaded ? 'opacity-100' : 'opacity-0'),
      )}
    />
  )

  const invalidSrc = typeof normalisedSrc === 'string' && !/^(https?:\/\/|\/|data:)/i.test(normalisedSrc)
  const failed = invalidSrc || (srcKey !== null && failedSrc === srcKey)
  const fallback = (
    <span className="absolute inset-0 flex items-center justify-center smartimage-fallback bg-gradient-to-br from-[#2a0a12] via-[#170a10] to-black text-[#d4af5f]" aria-hidden="true">
      <ImageOff className="h-8 w-8 opacity-70" />
    </span>
  )
  if (!fill) return failed ? <span className="relative inline-flex min-h-24 min-w-24">{fallback}</span> : image

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={cn(
        'absolute inset-0 block overflow-hidden bg-muted',
        !loaded && 'animate-pulse',
        wrapperClassName,
      )}
    >
      {failed ? fallback : image}
    </span>
  )
}

export default SmartImage
