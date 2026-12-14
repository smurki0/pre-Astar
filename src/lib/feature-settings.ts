import { db } from '@/lib/db'

/**
 * Server-side check for an admin on/off feature toggle stored as a
 * key-value site setting ('true' / 'false'). When the row does not exist
 * yet (fresh install) the feature follows `defaultEnabled`, matching the
 * storefront defaults in useSiteSettings. DB errors fail open to the
 * default so a settings hiccup never takes a feature down silently.
 */
export async function isFeatureEnabled(
  key: string,
  defaultEnabled = true,
): Promise<boolean> {
  try {
    const row = await db.setting.findUnique({ where: { key } })
    if (!row) return defaultEnabled
    return row.value !== 'false'
  } catch {
    return defaultEnabled
  }
}
