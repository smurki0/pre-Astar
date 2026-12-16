'use client'

/**
 * Uploads a single image and returns its public URL.
 *
 * Posts the file (multipart) to /api/upload, which authorises the request as an
 * admin and stores the file in Vercel Blob (production) or ./public/uploads
 * (local dev). Keeping a single server route means uploads need only ONE piece
 * of configuration in production: the BLOB_READ_WRITE_TOKEN environment variable.
 *
 * Before uploading, large photos are downscaled/recompressed in the browser
 * (see prepareImageForUpload): a 4000px, 4MB phone photo used to be stored
 * as-is, so every optimizer cache-miss and every raw <img> paid for the
 * original. Nothing on the storefront renders wider than the 2560px
 * deviceSize cap in next.config, so storing more pixels than that is waste.
 */
import { csrfFetch } from '@/lib/csrf-fetch'

// Longest edge kept. Covers the full-width hero (2560 deviceSize cap) and
// retina product gallery; anything larger only slows the optimizer down.
const MAX_DIMENSION = 2560
// Files already small enough (logos, icons, pre-optimised webp) upload as-is.
const SKIP_BELOW_BYTES = 800 * 1024
const WEBP_QUALITY = 0.82
// Server cap (Vercel request-body limit); checked after compression so the
// admin gets a clear message instead of a platform 413.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
// Favicon/SEO files are consumed as-is by browsers/crawlers; never re-encode.
const NO_COMPRESS_FOLDERS = new Set(['favicons', 'seo'])
const COMPRESSIBLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

/**
 * Downscale + re-encode to WebP when that actually helps. Any failure
 * (old browser, undecodable file, result not smaller) returns the original
 * file untouched, so upload behaviour never regresses.
 */
async function prepareImageForUpload(file: File, folder: string): Promise<File> {
  if (NO_COMPRESS_FOLDERS.has(folder) || !COMPRESSIBLE_TYPES.has(file.type)) {
    return file
  }
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return file
  }

  let bitmap: ImageBitmap
  try {
    // Respect EXIF orientation so portrait phone photos don't end up sideways
    // once the EXIF block is stripped by re-encoding.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    try {
      bitmap = await createImageBitmap(file)
    } catch {
      return file
    }
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height)
    if (longest <= MAX_DIMENSION && file.size <= SKIP_BELOW_BYTES) {
      return file
    }

    const scale = Math.min(1, MAX_DIMENSION / longest)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
    )
    // Keep the original if WebP encoding is unsupported (Safari < 14 returns
    // PNG) or somehow produced a bigger file.
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) {
      return file
    }

    const name = file.name.replace(/\.[^.]+$/, '') || 'image'
    return new File([blob], `${name}.webp`, { type: 'image/webp' })
  } catch {
    return file
  } finally {
    bitmap.close()
  }
}

export async function uploadImage(file: File, folder: string): Promise<string> {
  const prepared = await prepareImageForUpload(file, folder)
  if (prepared.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      'حجم الصورة كبير جداً حتى بعد الضغط (الحد الأقصى 4 ميجابايت). جرّبي صورة أصغر.',
    )
  }

  const formData = new FormData()
  formData.append('file', prepared)
  formData.append('folder', folder)

  const response = await csrfFetch('/api/upload', { method: 'POST', body: formData })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.error || data?.details || 'فشل رفع الصورة')
  }
  return data.url as string
}


/**
 * Best-effort cleanup of uploads abandoned before saving. The server only
 * deletes public Blob files that nothing in the database references, so a
 * saved image can never be removed through this path.
 */
export async function cleanupUploadedImages(urls: string[]): Promise<void> {
  const targets = [...new Set(urls.filter(u => typeof u === 'string' && u.includes('.public.blob.vercel-storage.com/')))]
  if (targets.length === 0) return
  try {
    await csrfFetch('/api/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: targets.slice(0, 50) }),
    })
  } catch {
    // Orphan cleanup must never break the admin flow.
  }
}
