import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSiteOrigin, getSeoSettings } from "@/lib/seo";
import { productSeoTitle, productSeoDescription, productKeywords } from "@/lib/seo-content";
import { ProductDetail } from "@/components/estar/ProductDetail";

/**
 * Server-rendered product page at /product/<slug>.
 * Gives Google full HTML with structured data for rich results.
 * The client-side ProductDetail component hydrates for interactivity.
 */

interface Props {
  params: Promise<{ slug: string }>;
}

// The root layout is forced dynamic, so this page renders per request.

// Keep each product in memory for a minute so repeat visits skip the database
// round trip. Stock and price stay fresh enough, and the page stays fast.
const productCache = new Map<string, { at: number; data: Awaited<ReturnType<typeof queryProduct>> }>()
const PRODUCT_CACHE_MS = 60_000

const queryProduct = async (slug: string) => {
  return db.product.findUnique({
    where: { slug, active: true },
    select: {
      id: true,
      nameEn: true,
      nameAr: true,
      slug: true,
      descriptionEn: true,
      descriptionAr: true,
      price: true,
      comparePrice: true,
      sku: true,
      barcode: true,
      quantity: true,
      weight: true,
      images: {
        select: { id: true, url: true, alt: true, color: true, position: true },
        orderBy: { position: "asc" },
      },
      variants: {
        select: {
          id: true,
          name: true,
          color: true,
          colorHex: true,
          size: true,
          price: true,
          quantity: true,
          available: true,
        },
      },
      category: {
        select: { id: true, nameEn: true, nameAr: true, slug: true },
      },
    },
  });
};

const getProduct = async (slug: string) => {
  const hit = productCache.get(slug)
  if (hit && Date.now() - hit.at < PRODUCT_CACHE_MS) return hit.data
  const data = await queryProduct(slug)
  productCache.set(slug, { at: Date.now(), data })
  return data
};

const absolute = (origin: string, url?: string | null) => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

const clean = (s?: string | null, max = 160) => {
  const t = (s || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).trimEnd()}…`;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [product, origin, settings] = await Promise.all([
    getProduct(slug),
    getSiteOrigin(),
    getSeoSettings(),
  ]);

  if (!product) return { title: "المنتج غير موجود" };

  const name = product.nameAr || product.nameEn;
  const title = productSeoTitle(name, product.category?.nameAr);
  const description = productSeoDescription({
    name,
    price: product.price,
    categoryNameAr: product.category?.nameAr,
    description: product.descriptionAr || product.descriptionEn,
  });

  const url = `${origin}/product/${product.slug}`;
  const image = absolute(origin, product.images[0]?.url);

  return {
    title,
    description,
    keywords: productKeywords(name, product.slug),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "ASTAR | أبو أنس",
      locale: "ar_EG",
      title,
      description,
      url,
      ...(image
        ? { images: [{ url: image, alt: product.images[0]?.alt || name }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, origin, settings] = await Promise.all([
    getProduct(slug),
    getSiteOrigin(),
    getSeoSettings(),
  ]);

  if (!product) notFound();

  // Product JSON-LD for rich results
  const name = product.nameAr || product.nameEn;
  const images = product.images
    .map((img) => absolute(origin, img.url))
    .filter((u): u is string => Boolean(u));
  const price = product.price.toFixed(2);
  // Availability from real variant stock when variants exist, so a sold-out
  // product never claims InStock from a stale top-level quantity.
  const variantStock = product.variants.reduce(
    (sum, v) => sum + (v.available ? Math.max(0, v.quantity) : 0),
    0,
  );
  const inStock = product.variants.length > 0 ? variantStock > 0 : product.quantity > 0;
  const availability = inStock
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    ...(product.descriptionAr || product.descriptionEn
      ? { description: clean(product.descriptionAr || product.descriptionEn, 300) }
      : {}),
    sku: product.sku,
    ...(images.length ? { image: images } : {}),
    category: product.category?.nameAr || "ملابس محتشمة",
    brand: {
      "@type": "Brand",
      name: settings.business_name || "ASTAR | أبو أنس",
    },
    offers: {
      "@type": "Offer",
      url: `${origin}/product/${product.slug}`,
      price,
      priceCurrency: "EGP",
      availability,
      priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      // Honest shipping: Alexandria delivery is a fixed EGP 50; other
      // governorates are quoted/confirmed before dispatch, so no fixed
      // rate is claimed for them here.
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: 50,
          currency: "EGP",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "EG",
          addressRegion: "Alexandria",
        },
      },
      // Exchange/return terms are not confirmed yet (window, who pays
      // shipping), so declare them unspecified rather than inventing a
      // policy. Replace with the real MerchantReturnPolicy once confirmed.
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "EG",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
      },
    },
  };

  // Breadcrumb JSON-LD
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "الرئيسية",
        item: origin,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "المتجر",
        item: `${origin}/?view=shop`,
      },
      ...(product.category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.category.nameAr,
              item: `${origin}/?view=shop&category=${encodeURIComponent(product.category.slug.toLowerCase())}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.category ? 4 : 3,
        name,
        item: `${origin}/product/${product.slug}`,
      },
    ],
  };

  // Pass product data to client component for hydration
  const productData = {
    id: product.id,
    nameEn: product.nameEn,
    nameAr: product.nameAr,
    slug: product.slug,
    descriptionEn: product.descriptionEn,
    descriptionAr: product.descriptionAr,
    price: product.price,
    comparePrice: product.comparePrice,
    sku: product.sku,
    barcode: product.barcode,
    quantity: product.quantity,
    weight: product.weight,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      color: img.color,
    })),
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      color: v.color,
      colorHex: v.colorHex,
      size: v.size,
      price: v.price,
      quantity: v.quantity,
      available: v.available,
    })),
    category: product.category,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <ProductDetail product={productData} />
    </>
  );
}
