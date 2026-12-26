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

export const HOME_TITLE = "استار | أبو أنس لملابس المحجبات";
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
  if (s.includes("new") || nameAr.includes("وصل حديث")) {
    return {
      phrase: `${nameAr || "وصل حديثاً"} لملابس المحجبات`,
      intro:
        `تصفحي منتجات ${nameAr} من ASTAR أبو أنس في الإسكندرية، مع المقاسات والألوان ` +
        "المتاحة موضحة في صفحة كل منتج. " +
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
  // Niqab: the stored admin description is broken (starts «جموعة» and lacks
  // brand/COD/delivery), so the approved wording wins over the stored value.
  if (slug.toLowerCase().includes("niqab") || nameAr.includes("نقاب")) {
    const count = productCount && productCount > 0 ? productCount : 1;
    return `تسوقي نقاب للمحجبات (${count} منتج متاح) من ASTAR | أبو أنس في الإسكندرية. مجموعة نقابات بخامات مريحة وتصاميم عملية تجمع بين الاحتشام والأناقة. الدفع عند الاستلام، والتوصيل داخل الإسكندرية 50 جنيهًا.`;
  }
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

/** Truncate at a word boundary so snippets never end mid-word. */
function truncateAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function productSeoDescription(opts: {
  name: string;
  price: number;
  categoryNameAr?: string | null;
  description?: string | null;
}): string {
  // Short lead + short ordering tail, so the real product description
  // excerpt actually fits the ~160-char snippet instead of being crowded
  // out by generic shop copy (the old builder truncated mid-word and never
  // included any of the product's own description).
  const lead = `${opts.name} بسعر ${formatPriceEgp(opts.price)}.`;
  const tail = "الدفع عند الاستلام، وتوصيل الإسكندرية 50 جنيهًا.";
  const raw = (opts.description || "").replace(/\s+/g, " ").trim();
  const room = 160 - lead.length - tail.length - 2;
  if (!raw || room < 30) return truncateAtWord(`${lead} ${tail}`, 160);
  // Prefer whole sentences from the real description; fall back to a
  // word-boundary excerpt when the first sentence alone is too long.
  const sentences = raw.split(/(?<=[.!؟])\s+/).filter(Boolean);
  let excerpt = "";
  for (const sentence of sentences) {
    const next = excerpt ? `${excerpt} ${sentence}` : sentence;
    if (next.length > room) break;
    excerpt = next;
  }
  if (!excerpt) excerpt = truncateAtWord(sentences[0] || raw, room);
  return `${lead} ${excerpt} ${tail}`;
}


/** Search terms buyers actually use, per product type; generic across colours. */
export function productKeywords(name: string, slug?: string | null): string[] {
  const base = [name, "ملابس محجبات", "ملابس محتشمة", "الإسكندرية", "الدفع عند الاستلام", "استار أبو أنس", "أبو أنس لملابس المحجبات"];
  const hay = `${name} ${slug || ""}`.toLowerCase();
  if (hay.includes("بالطو") || hay.includes("coat") || hay.includes("كوت")) {
    return ["بالطو شتوي طويل", "بالطو شتوي للمحجبات", "كوت طويل محجبات", "جاكيت شتوي طويل للمحجبات", "بالطو حريمي طويل", "ملابس محجبات شتوية", "بالطو بكابيشو", ...base];
  }
  if (hay.includes("عباي") || hay.includes("abaya")) return ["عبايات محتشمة", "عباية للمحجبات", ...base];
  if (hay.includes("إدناء") || hay.includes("ednaa")) return ["إدناء محتشم", "إدناء طبقتين", ...base];
  if (hay.includes("نقاب") || hay.includes("niqab")) return ["نقاب محتشم", "نقاب أسود", ...base];
  if (hay.includes("فستان") || hay.includes("dress")) return ["فساتين محتشمة", "فستان محجبات", ...base];
  return base;
}
