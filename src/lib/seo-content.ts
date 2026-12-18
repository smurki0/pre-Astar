/**
 * Shared Arabic SEO copy for ASTAR. Client-safe (no DB imports) so both the
 * server metadata in app/page.tsx and visible category intros in the
 * storefront use exactly the same truthful wording.
 *
 * Facts used here are only the confirmed ones: cash on delivery, Alexandria
 * delivery EGP 50, other governorates quoted/confirmed on order. No fabric,
 * measurements, hours, or return terms are claimed.
 */

export const SEO_BRAND = "ASTAR | أبو أنس";

export const ORDERING_FACTS =
  "الدفع عند الاستلام، والتوصيل داخل الإسكندرية 50 جنيهًا، وشحن باقي المحافظات يُحدد عند تأكيد الطلب.";

export const HOME_TITLE = "عبايات وإدناء ونقاب وملابس محجبات في الإسكندرية";
export const HOME_DESCRIPTION =
  "استار أبو أنس (استار حجاب) — أبو أنس لملابس المحجبات في الإسكندرية: عبايات وإدناء ونقاب وفساتين محتشمة. " +
  ORDERING_FACTS;

/** Brand name variants people actually search for; used in schema alternateName. */
export const BRAND_ALTERNATE_NAMES = [
  "ASTAR",
  "استار",
  "استار أبو أنس",
  "استار حجاب",
  "أبو أنس لملابس المحجبات",
  "ASTAR Hijab",
  "Abu Anas",
];

export function formatPriceEgp(price: number): string {
  return `${price.toLocaleString("ar-EG-u-nu-latn")} جنيه`;
}

interface CategoryCopy {
  /** Search-facing phrase, e.g. "عبايات محتشمة". */
  phrase: string;
  intro: string;
}

function categoryCopy(slug: string, nameAr: string): CategoryCopy {
  const s = slug.toLowerCase();
  if (s.includes("abaya") || nameAr.includes("عباي")) {
    return {
      phrase: "عبايات محتشمة",
      intro:
        "تشكيلة عبايات محتشمة بموديلات عملية وأنيقة تناسب الخروج اليومي والمناسبات، " +
        "مع مقاسات وألوان موضحة في صفحة كل منتج. اختاري العباية المناسبة واطلبيها من " +
        "محل أبو أنس في الإسكندرية، " +
        ORDERING_FACTS,
    };
  }
  if (s.includes("ednaa") || nameAr.includes("إدناء") || nameAr.includes("ادناء")) {
    return {
      phrase: "إدناء محتشم",
      intro:
        "موديلات إدناء محتشمة واسعة ومريحة بإطلالة أنيقة، مع تفاصيل المقاسات والألوان " +
        "المتاحة في صفحة كل منتج. اطلبي من ASTAR أبو أنس في الإسكندرية، " +
        ORDERING_FACTS,
    };
  }
  if (s.includes("niqab") || nameAr.includes("نقاب")) {
    return {
      phrase: "نقاب محتشم",
      intro:
        "تشكيلة نقاب بتصميمات بسيطة وأنيقة لتغطية محتشمة ومريحة طوال اليوم، " +
        "مع الألوان المتاحة موضحة في صفحة كل منتج. اطلبي من ASTAR أبو أنس في الإسكندرية، " +
        ORDERING_FACTS,
    };
  }
  if (s.includes("dress") || nameAr.includes("فستان") || nameAr.includes("فساتين")) {
    return {
      phrase: "فساتين محتشمة",
      intro:
        "فساتين محتشمة أنيقة بموديلات تناسب الخروج والمناسبات، مع المقاسات والألوان " +
        "المتاحة في صفحة كل منتج. اطلبي من ASTAR أبو أنس في الإسكندرية، " +
        ORDERING_FACTS,
    };
  }
  if (s.includes("hijab") || nameAr.includes("حجاب")) {
    return {
      phrase: "حجاب وملابس محجبات",
      intro:
        `تشكيلة ${nameAr} من ASTAR أبو أنس في الإسكندرية، مع تفاصيل كل منتج ومقاساته ` +
        "وألوانه المتاحة في صفحته. " +
        ORDERING_FACTS,
    };
  }
  return {
    phrase: `${nameAr} للملابس المحتشمة`,
    intro:
      `تصفحي منتجات ${nameAr} من ASTAR أبو أنس في الإسكندرية، مع المقاسات والألوان ` +
      "المتاحة موضحة في صفحة كل منتج. " +
      ORDERING_FACTS,
  };
}

export function categoryIntro(slug: string, nameAr: string): string {
  return categoryCopy(slug, nameAr).intro;
}

export function categoryTitle(slug: string, nameAr: string): string {
  return `${categoryCopy(slug, nameAr).phrase} في الإسكندرية | ${SEO_BRAND}`;
}

export function categoryDescription(
  slug: string,
  nameAr: string,
  productCount?: number,
  adminDescription?: string | null,
): string {
  const admin = (adminDescription || "").replace(/\s+/g, " ").trim();
  // A real admin-written description wins; the template only fills the gap.
  if (admin.length >= 40) return admin.length <= 160 ? admin : `${admin.slice(0, 159).trimEnd()}…`;
  const count =
    productCount && productCount > 0 ? ` (${productCount} منتج متاح)` : "";
  const text = `تسوقي ${categoryCopy(slug, nameAr).phrase}${count} من ${SEO_BRAND} في الإسكندرية. ${ORDERING_FACTS}`;
  return text.length <= 160 ? text : `${text.slice(0, 159).trimEnd()}…`;
}

export function productSeoTitle(name: string, categoryNameAr?: string | null): string {
  return categoryNameAr ? `${name} - ${categoryNameAr} | ${SEO_BRAND}` : `${name} | ${SEO_BRAND}`;
}

export function productSeoDescription(opts: {
  name: string;
  price: number;
  categoryNameAr?: string | null;
  description?: string | null;
}): string {
  const category = opts.categoryNameAr ? ` من تصنيف ${opts.categoryNameAr}` : "";
  const lead = `${opts.name}${category} بسعر ${formatPriceEgp(opts.price)} من ${SEO_BRAND}. ${ORDERING_FACTS}`;
  const raw = (opts.description || "").replace(/\s+/g, " ").trim();
  if (!raw) return lead.length <= 160 ? lead : `${lead.slice(0, 159).trimEnd()}…`;
  // Keep price + ordering facts (what shoppers search for) and fit as much of
  // the real product description as the snippet allows.
  const room = 160 - lead.length - 1;
  if (room < 25) return lead.length <= 160 ? lead : `${lead.slice(0, 159).trimEnd()}…`;
  const snippet = raw.length <= room ? raw : `${raw.slice(0, room - 1).trimEnd()}…`;
  return `${lead} ${snippet}`;
}

