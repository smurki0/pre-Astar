import type { Metadata } from 'next'
import { ResetPasswordClient } from './ResetPasswordClient'

// One-time reset links are issued by an admin and sent over WhatsApp.
// Never index this page and never leak the token via the Referer header.
export const metadata: Metadata = {
  title: 'استعادة كلمة المرور',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const token = Array.isArray(sp.token) ? sp.token[0] : sp.token
  return <ResetPasswordClient token={token ?? ''} />
}
