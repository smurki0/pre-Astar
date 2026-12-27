import type { Metadata } from "next";
import { cache } from "react";
import { redirect } from "next/navigation";
import Storefront from "./Storefront";
import { db } from "@/lib/db";
import { getSiteOrigin, getSeoSettings, buildStoreUrl } from "@/lib/seo";
import {
  HOME_TITLE,
  HOME_DESCRIPTION,
  ORDERING_FACTS,
  categoryTitle,
  categoryDescription,
  productSeoTitle,
  productSeoDescription,
} from "@/lib/seo-content";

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
      select: {
        slug: true,
        nameAr: true,
        nameEn: true,
        descriptionAr: true,
        descriptionEn: true,
        image: true,
        _count: { select: { products: { where: { active: true } }, additionalProducts: { where: { active: true } } } },
        products: {
          where: { active: true },
          select: { images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 } },
          orderBy: { updatedAt: "desc" },
          take: 1,
        },
      },
    });
  } catch {
    return null;
  }
});

/** First real product photo, used as the share image for listing pages. */
const getShareImage = cache(async (categorySlug?: string) => {
  try {
    const product = await db.product.findFirst({
      where: {
        active: true,
        images: { some: {} },
        ...(categorySlug
          ? { category: { slug: { equals: categorySlug, mode: "insensitive" as const } } }
          : {}),
      },
      select: {
        nameAr: true,
        images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
      },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    });
    const img = product?.images[0];
    return img ? { url: img.url, alt: img.alt || product.nameAr } : null;
  } catch {
    return null;
  }
});

/** Active products for ItemList structured data on listing pages. */
const getListingProducts = cache(async (categorySlug?: string) => {
  try {
    return await db.product.findMany({
      where: {
        active: true,
        ...(categorySlug
          ? { category: { slug: { equals: categorySlug, mode: "insensitive" as const } } }
          : {}),
      },
      select: { nameAr: true, nameEn: true, slug: true },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
      take: 50,
    });
  } catch {
    return [];
  }
});

const getListingCategories = cache(async () => {
  try {
    return await db.category.findMany({
      where: { active: true, OR: [{ products: { some: { active: true } } }, { additionalProducts: { some: { active: true } } }] },
      select: { nameAr: true, slug: true },
      orderBy: [{ order: "asc" }, { nameEn: "asc" }],
      take: 50,
    });
  } catch {
    return [];
  }
});

const absolute = (origin: string, url?: string | null) => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

/** OpenGraph + Twitter pair so every page shares with its own title/image. */
function social(
  origin: string,
  title: string,
  description: string,
  url: string,
  image?: { url: string; alt: string } | null,
): Pick<Metadata, "openGraph" | "twitter"> {
  const img = image ? absolute(origin, image.url) : undefined;
  return {
    openGraph: {
      type: "website",
      siteName: "ASTAR | أبو أنس",
      title,
      description,
      url,
      locale: "ar_EG",
      ...(img ? { images: [{ url: img, alt: image!.alt }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(img ? { images: [img] } : {}),
    },
  };
}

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
  const rawBrand = (settings.business_name || "").trim();
  const brand =
    rawBrand && !rawBrand.includes("استآر") ? rawBrand : "ASTAR | أبو أنس";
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
    const title = productSeoTitle(name, product.category?.nameAr);
    const description = productSeoDescription({
      name,
      price: product.price,
      categoryNameAr: product.category?.nameAr,
      description: product.descriptionAr || product.descriptionEn,
    });
    // Old query-param URL points search engines to the real /product/<slug> page.
    const url = `${origin}/product/${product.slug}`;
    const image = product.images[0]
      ? { url: product.images[0].url, alt: product.images[0].alt || name }
      : null;

    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  if (view === "shop") {
    const cat = category ? await getCategory(category) : null;
    const title = cat
      ? categoryTitle(cat.slug, cat.nameAr || cat.nameEn)
      : `متجر عبايات وإدناء ونقاب وملابس محجبات | ${brand}`;
    const description = cat
      ? categoryDescription(cat.slug, cat.nameAr || cat.nameEn, cat._count.products + cat._count.additionalProducts, cat.descriptionAr)
      : `تسوقي كل منتجات ${brand}: عبايات وإدناء ونقاب وفساتين محتشمة في الإسكندرية. ${ORDERING_FACTS}`;
    const url = buildStoreUrl(origin, "shop", category ? { category: category.toLowerCase() } : undefined);
    const image =
      cat?.image
        ? { url: cat.image, alt: cat.nameAr || cat.nameEn }
        : cat?.products[0]?.images[0]
          ? { url: cat.products[0].images[0].url, alt: cat.products[0].images[0].alt || (cat.nameAr || cat.nameEn) }
          : await getShareImage(category || undefined);
    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  if (view === "categories") {
    const title = `عبايات وإدناء ونقاب للمحجبات في الإسكندرية | ${brand}`;
    const description = `تصفحي تصنيفات ملابس المحجبات من ${brand} في الإسكندرية: عبايات وإدناء ونقاب وبالطو شتوي طويل. ${ORDERING_FACTS}`;
    const url = buildStoreUrl(origin, "categories");
    const image = await getShareImage();
    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  if (view === "about") {
    const title = `من نحن - ${brand} في الإسكندرية`;
    const description = `تعرّفي على استار أبو أنس (استار حجاب): محل أبو أنس لملابس المحجبات في المندرة قبلي بالإسكندرية، عبايات وإدناء ونقاب وفساتين محتشمة والدفع عند الاستلام.`;
    const url = buildStoreUrl(origin, "about");
    const image = await getShareImage();
    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  if (view === "contact") {
    const title = `اتصلي بنا - ${brand}`;
    const description = `تواصلي مع استار أبو أنس في الإسكندرية واتساب أو إيميل للاستفسار عن العبايات والإدناء والنقاب والمقاسات والطلبات والتوصيل، والدفع عند الاستلام.`;
    const url = buildStoreUrl(origin, "contact");
    const image = await getShareImage();
    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  const policyTitles: Record<string, string> = {
    shipping: "سياسة الشحن والتوصيل",
    returns: "سياسة الاستبدال والاسترجاع",
    privacy: "سياسة الخصوصية",
    terms: "الشروط والأحكام",
  };
  const policyDescriptions: Record<string, string> = {
    shipping: `سياسة الشحن والتوصيل في ${brand}: التوصيل داخل الإسكندرية 50 جنيهًا، وشحن باقي المحافظات يُحدد عند تأكيد الطلب، والدفع عند الاستلام.`,
    returns: `سياسة الاستبدال والاسترجاع في ${brand}: إرجاع واستبدال خلال 14 يومًا من تاريخ الشراء بحالة المنتج الأصلية، والدفع عند الاستلام.`,
    privacy: `سياسة الخصوصية في متجر ${brand} وكيفية التعامل مع بيانات العملاء والطلبات.`,
    terms: `الشروط والأحكام الخاصة بالطلب من متجر ${brand} للعبايات وملابس المحجبات في الإسكندرية.`,
  };
  if (policyTitles[view]) {
    const title = `${policyTitles[view]} | ${brand}`;
    const description = policyDescriptions[view];
    const url = buildStoreUrl(origin, view);
    const image = await getShareImage();
    return {
      title,
      description,
      alternates: { canonical: url },
      ...social(origin, title, description, url, image),
      robots: { index: true, follow: true },
    };
  }

  // Home gets explicit keyword-rich metadata: the admin-saved SEO text was
  // generic (no عبايات/إدناء/نقاب/الإسكندرية/الدفع عند الاستلام), which kept
  // the homepage invisible for the searches that matter. Canonical stays the
  // bare origin so query strings do not split it.
  const url = `${origin}/`;
  const image = await getShareImage();
  return {
    title: { absolute: HOME_TITLE },
    description: HOME_DESCRIPTION,
    keywords: [
      "عبايات", "عبايات الإسكندرية", "إدناء", "نقاب", "فساتين محتشمة",
      "ملابس محجبات", "حجاب", "الدفع عند الاستلام", "أبو أنس", "ASTAR", "استار أبو أنس", "استار حجاب", "أبو أنس لملابس المحجبات", "ASTAR Hijab",
    ],
    alternates: { canonical: url },
    ...social(origin, HOME_TITLE, HOME_DESCRIPTION, url, image),
    robots: { index: true, follow: true },
  };
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  // /?view=home duplicates / (both were indexed): send it to the canonical /.
  if (first(sp.view) === "home" && Object.keys(sp).length === 1) redirect("/");
  const view = first(sp.view) || "home";
  const id = first(sp.id);
  const categoryParam = first(sp.category);
  const product = view === "product" && id ? await getProduct(id) : null;

  // CollectionPage + ItemList so Google understands the listing pages and
  // their real product/category links (no ratings or prices are claimed here
  // beyond what the linked product pages themselves declare).
  let listingSchema: string | null = null;
  if (view === "home" || view === "shop" || view === "categories") {
    const origin = await getSiteOrigin();
    if (view === "categories") {
      const categories = await getListingCategories();
      if (categories.length) {
        listingSchema = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "عبايات وإدناء ونقاب للمحجبات في الإسكندرية",
          url: buildStoreUrl(origin, "categories"),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: categories.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.nameAr,
              url: buildStoreUrl(origin, "shop", { category: c.slug.toLowerCase() }),
            })),
          },
        });
      }
    } else {
      const cat = view === "shop" && categoryParam ? await getCategory(categoryParam) : null;
      const products = await getListingProducts(view === "shop" ? categoryParam : undefined);
      if (products.length) {
        listingSchema = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: cat
            ? categoryTitle(cat.slug, cat.nameAr || cat.nameEn)
            : view === "shop"
              ? "متجر عبايات وإدناء ونقاب وملابس محجبات"
              : HOME_TITLE,
          url:
            view === "shop"
              ? buildStoreUrl(origin, "shop", categoryParam ? { category: categoryParam.toLowerCase() } : undefined)
              : `${origin}/`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: products.map((prod, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: prod.nameAr || prod.nameEn,
              url: `${origin}/product/${prod.slug}`,
            })),
          },
        });
      }
    }
  }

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
      category: product.category?.nameAr || "ملابس محتشمة",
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
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: 14,
        },
      },
    });
  }

  return (
    <>
      {listingSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: listingSchema.replace(/</g, '\\u003c') }}
        />
      )}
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

// Redeploy after Prisma advisory-lock build error (concurrent builds).
// retry 2
