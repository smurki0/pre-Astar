import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'
import { getSiteOrigin, buildStoreUrl } from '@/lib/seo'

// Always render fresh so newly added products/categories appear.
export const dynamic = 'force-dynamic'
export const revalidate = 3600

/**
 * Native App Router sitemap -> served at /sitemap.xml.
 *
 * Previously the only sitemap lived at /api/seo/sitemap and pointed at
 * /product/{slug}, /about, /contact ... routes that DO NOT EXIST in this
 * query-param SPA, so every entry 404'd. This generates the REAL crawlable
 * `?view=` URLs the storefront actually serves.
 */
// Next.js writes item.url into <loc> without XML escaping, so the `&` in
// query strings (e.g. ?view=shop&category=x) produced invalid XML and Google
// Search Console reported "Parsing error". Escape it here.
const xmlLoc = (url: string) => url.replace(/&/g, '&amp;')

/**
 * Date of the last MATERIAL site-wide content change (brand/identity,
 * homepage/shop/category copy, product meta descriptions, policies...).
 * Bump this whenever such a change ships so sitemap lastmod stays honest:
 * a fixed real date, never a regenerating "now" (which teaches Google to
 * ignore lastmod) and never a future date.
 * 2026-12-19: favicon/identity fix, brand/services section, winter theme,
 * per-product meta descriptions.
 * 2026-12-28: winter category visible with coat (retry).
 */
const SITE_CONTENT_UPDATED = new Date('2026-12-28T00:00:00.000Z')

const maxDate = (a: Date, b: Date) => (a.getTime() >= b.getTime() ? a : b)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await getSiteOrigin()

  const entries: MetadataRoute.Sitemap = [
    { url: xmlLoc(buildStoreUrl(origin)), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'daily', priority: 1.0 },
    { url: xmlLoc(buildStoreUrl(origin, 'shop')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'daily', priority: 0.9 },
    { url: xmlLoc(buildStoreUrl(origin, 'categories')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'weekly', priority: 0.8 },
    { url: xmlLoc(buildStoreUrl(origin, 'about')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'monthly', priority: 0.5 },
    { url: xmlLoc(buildStoreUrl(origin, 'contact')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'monthly', priority: 0.5 },
    { url: xmlLoc(buildStoreUrl(origin, 'shipping')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'monthly', priority: 0.4 },
    { url: xmlLoc(buildStoreUrl(origin, 'returns')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'monthly', priority: 0.4 },
    { url: xmlLoc(buildStoreUrl(origin, 'privacy')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'yearly', priority: 0.3 },
    { url: xmlLoc(buildStoreUrl(origin, 'terms')), lastModified: SITE_CONTENT_UPDATED, changeFrequency: 'yearly', priority: 0.3 },
  ]

  try {
    const [products, categories] = await Promise.all([
      db.product.findMany({
        where: { active: true },
        select: { id: true, slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 5000,
      }),
      db.category.findMany({
        // Only categories that actually contain active products; empty
        // categories (hijabs/accessories/new-arrivals) are thin pages.
        where: { active: true, OR: [{ products: { some: { active: true } } }, { additionalProducts: { some: { active: true } } }] },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 1000,
      }),
    ])

    for (const p of products) {
      entries.push({
        // Real server-rendered product pages with slug in the path.
        url: xmlLoc(`${origin}/product/${p.slug}`),
        // Meta descriptions changed site-wide on SITE_CONTENT_UPDATED, so a
        // product row older than that still changed on that date.
        lastModified: maxDate(p.updatedAt, SITE_CONTENT_UPDATED),
        changeFrequency: 'weekly',
        priority: 0.9,
      })
    }
    for (const c of categories) {
      entries.push({
        url: xmlLoc(buildStoreUrl(origin, 'shop', { category: c.slug.toLowerCase() })),
        lastModified: maxDate(c.updatedAt, SITE_CONTENT_UPDATED),
        changeFrequency: 'weekly',
        priority: 0.8,
      })
    }
  } catch {
    // DB unavailable at build -> return static entries only.
  }

  return entries
}
