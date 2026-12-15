/** Best-effort deletion of orphaned Vercel Blob uploads. Never throws. */
export async function deleteBlobUrls(urls: (string | null | undefined)[]): Promise<void> {
  const targets = [...new Set(urls.filter((u): u is string =>
    typeof u === 'string' && /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(u)))]
  if (targets.length === 0) return
  try {
    const { del } = await import('@vercel/blob')
    await del(targets)
  } catch (error) {
    console.error('Blob cleanup failed (non-fatal):', error)
  }
}
