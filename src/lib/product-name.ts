// Primary/secondary product name by site language: Arabic name leads when
// the site language is Arabic, English name leads when it is English.
export function productNames(
  product: { nameAr?: string | null; nameEn?: string | null },
  language: string,
): { primary: string; secondary: string } {
  const ar = product.nameAr?.trim() || '';
  const en = product.nameEn?.trim() || '';
  return language === 'ar'
    ? { primary: ar || en, secondary: ar && en ? en : '' }
    : { primary: en || ar, secondary: ar && en ? ar : '' };
}

