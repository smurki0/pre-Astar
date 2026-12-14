import type { Metadata } from "next";
import React, { cache } from "react";
import { redirect } from "next/navigation";
import Storefront from "./Storefront";
import { db } from "@/lib/db";
import { getSiteOrigin, getSeoSettings, buildStoreUrl } from "@/lib/seo";

/**
 * The storefront is one route ("/") that swaps pages via `?view=` query params.
 * This file is the server shell: it reads the query params and gives each page
 * its own <title>, description, canonical and robots tag, so Google sees a
 * distinct page instead of one title for the whole site. The UI itself lives in
 * Storefront.tsx (client component).
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

// Views that are real content and may be indexed.
const INDEXABLE = new Set(["home", "shop", "categories", "product", "about", "contact", "shipping", "returns", "privacy", "terms"]);

// Human titles for non-indexable views (checkout, cart, account...).
// The tab must never show internal wording like "not available for indexing".
const VIEW_TITLES: Record<string, string> = {
  cart: "سلة التسوق",
  checkout: "إتمام الشراء",
  wishlist: "المفضلة",
  login: "تسجيل الدخول",
  profile: "حسابي",
  orders: "طلباتي",
  admin: "لوحة التحكم",
};

const getProduct = cache(async (id: string) => {
  try {
    return await db.product.findUnique({
      where: { id },
      select: {
        id: true,
        nameEn: true,
        nameAr: true,
        slug: true,
        descriptionAr: true,
        descriptionEn: true,
        price: true,
        comparePrice: true,
        sku: true,
        quantity: true,
        active: true,
        updatedAt: true,
        images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 4 },
        category: { select: { nameAr: true, nameEn: true } },
      },
    });
  } catch {
    return null;
  }
});

const getCategory = cache(async (slug: string) => {
  try {
    return await db.category.findFirst({
      where: { slug: { equals: slug, mode: "insensitive" } },
      select: { nameAr: true, nameEn: true, descriptionAr: true, descriptionEn: true },
    });
  } catch {
    return null;
  }
});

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

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const view = first(sp.view) || "home";
  const id = first(sp.id);
  const category = first(sp.category);
  const search = first(sp.search);

  const [origin, settings] = await Promise.all([getSiteOrigin(), getSeoSettings()]);
  const brand = settings.business_name || "ASTAR | أبو أنس";
  const noIndexPage: Metadata = {
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
  };

  // Private or search-result pages must not be indexed: they are thin,
  // duplicated, or personal. They stay crawlable for the crawler to see the tag.
  if (!INDEXABLE.has(view)) return { ...noIndexPage, title: VIEW_TITLES[view] || brand };
  // Search-result pages are thin and duplicated: keep them out of the index.
  if (view === "shop" && search) {
    return { ...noIndexPage, title: "نتائج البحث" };
  }

  if (view === "product") {
    const product = id ? await getProduct(id) : null;
    if (!product || !product.active) return { ...noIndexPage, title: "المنتج غير موجود" };

    const name = product.nameAr || product.nameEn;
    const description =
      clean(product.descriptionAr || product.descriptionEn) ||
      `تسوقي ${name} من ${brand}. الدفع عند الاستلام، والتوصيل داخل الإسكندرية 50 جنيه.`;
    // Old query-param URL points search engines to the real /product/<slug> page.
    const url = `${origin}/product/${product.slug}`;
    const image = absolute(origin, product.images[0]?.url);

    return {
      title: name,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        title: name,
        description,
        url,
        ...(image ? { images: [{ url: image, alt: product.images[0]?.alt || name }] } : {}),
      },
      twitter: {
        card: "summary_large_image",
        title: name,
        description,
        ...(image ? { images: [image] } : {}),
      },
      robots: { index: true, follow: true },
    };
  }

  if (view === "shop") {
    const cat = category ? await getCategory(category) : null;
    const title = cat
      ? `${cat.nameAr || cat.nameEn} | ${brand}`
      : `متجر ${brand} - كل المنتجات`;
    const description =
      clean(cat?.descriptionAr || cat?.descriptionEn) ||
      `تسوقي كل المنتجات في متجر ${brand}: عبايات، حجابات، فساتين وملابس محتشمة عصرية.`;
    const url = buildStoreUrl(origin, "shop", category ? { category: category.toLowerCase() } : undefined);
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "website", title, description, url },
      robots: { index: true, follow: true },
    };
  }

  if (view === "categories") {
    const title = `التصنيفات | ${brand}`;
    const description = `تصفحي تصنيفات ${brand}: عبايات، حجابات، فساتين وملابس محتشمة، والدفع عند الاستلام.`;
    const url = buildStoreUrl(origin, "categories");
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "website", title, description, url },
      robots: { index: true, follow: true },
    };
  }

  if (view === "about") {
    const title = `من نحن | ${brand}`;
    const description = `تعرّفي على ${brand}: قصة المتجر، وأزياء محتشمة عصرية بجودة عالية.`;
    const url = buildStoreUrl(origin, "about");
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "website", title, description, url },
      robots: { index: true, follow: true },
    };
  }

  if (view === "contact") {
    const title = `اتصلي بنا | ${brand}`;
    const description = `تواصلي مع فريق ${brand} للاستفسارات والمساعدة في الطلبات والشحن.`;
    const url = buildStoreUrl(origin, "contact");
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "website", title, description, url },
      robots: { index: true, follow: true },
    };
  }

  const policyTitles: Record<string, string> = {
    shipping: "سياسة الشحن والتوصيل",
    returns: "سياسة الاستبدال والاسترجاع",
    privacy: "سياسة الخصوصية",
    terms: "الشروط والأحكام",
  };
  if (policyTitles[view]) {
    const title = `${policyTitles[view]} | ${brand}`;
    const url = buildStoreUrl(origin, view);
    return {
      title,
      alternates: { canonical: url },
      openGraph: { type: "website", title, url },
      robots: { index: true, follow: true },
    };
  }

  // Home: keep the admin-managed SEO title/description from the layout, and
  // make the canonical the bare origin so query strings do not split it.
  return { alternates: { canonical: `${origin}/` }, robots: { index: true, follow: true } };
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  // /?view=home duplicates / (both were indexed): send it to the canonical /.
  if (first(sp.view) === "home" && Object.keys(sp).length === 1) redirect("/");
  const view = first(sp.view) || "home";
  const id = first(sp.id);
  const product = view === "product" && id ? await getProduct(id) : null;

  let productSchema: string | null = null;
  if (product && product.active) {
    const origin = await getSiteOrigin();
    const name = product.nameAr || product.nameEn;
    const images = product.images
      .map((img) => absolute(origin, img.url))
      .filter((u): u is string => Boolean(u));
    productSchema = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name,
      ...(product.descriptionAr || product.descriptionEn
        ? { description: queryText(product.descriptionAr || product.descriptionEn, 300) }
        : {}),
      sku: product.sku,
      ...(images.length ? { image: images } : {}),
      category: "Apparel & Accessories > Clothing",
      brand: { "@type": "Brand", name: "ASTAR | أبو أنس" },
      offers: {
        "@type": "Offer",
        url: `${origin}/product/${product.slug}`,
        price: product.price.toFixed(2),
        priceCurrency: "EGP",
        availability:
          product.quantity > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: 50, currency: "EGP" },
          shippingDestination: {
            "@type": "DefinedRegion",
            addressCountry: "EG",
            addressRegion: "Alexandria",
          },
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "EG",
          returnPolicyCategory: "https://schema.org/MerchantReturnUnspecified",
        },
      },
    });
  }

  return (
    <>
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productSchema.replace(/</g, '\\u003c') }}
        />
      )}
      <Storefront />
    </>
  );
}

function queryText(s: string, max: number) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}
