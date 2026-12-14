/**
 * Client-safe helpers for the WhatsApp password-recovery flow.
 *
 * There is no email reset: a customer who forgot her password messages the
 * shop on WhatsApp, and an admin issues a one-time reset link from
 * Admin > Users and sends it back on WhatsApp. These builders produce the
 * wa.me deep links (with the Arabic message prefilled) for both sides.
 */

import { buildWhatsAppUrl, sanitizePhone } from '@/lib/whatsapp'

/**
 * Normalise a phone number for wa.me (bare digits incl. country code).
 * Egyptian numbers are commonly stored locally as 01xxxxxxxxx, so a leading
 * 0 (or a bare 1xxxxxxxxx) is upgraded to the +20 form. Numbers that already
 * carry a country code are left as-is.
 */
export function normalizeWhatsAppPhone(phone: string | null | undefined): string {
  let digits = sanitizePhone(phone || '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = `20${digits.slice(1)}`
  else if (digits.length === 10 && digits.startsWith('1')) digits = `20${digits}`
  return digits
}

/**
 * wa.me link to the SHOP's WhatsApp with a "forgot my password" message,
 * including the email/phone the customer already typed (when provided) so
 * the admin can find the account. Returns '' when no shop number is set.
 */
export function forgotPasswordWhatsAppUrl(
  shopWhatsApp: string | null | undefined,
  identity: { email?: string; phone?: string },
): string {
  const lines = ['السلام عليكم، نسيت كلمة مرور حسابي في ASTAR.']
  const email = identity.email?.trim()
  const phone = identity.phone?.trim()
  if (email) lines.push(`الإيميل: ${email}`)
  if (phone) lines.push(`رقم الهاتف: ${phone}`)
  lines.push('ممكن تبعتولي رابط استعادة كلمة المرور؟')
  return buildWhatsAppUrl(normalizeWhatsAppPhone(shopWhatsApp), lines.join('\n'))
}

/**
 * wa.me link to the CUSTOMER's WhatsApp with the ready-to-send reset-link
 * message (admin side). Returns '' when the user has no usable phone.
 */
export function resetLinkWhatsAppUrl(
  userPhone: string | null | undefined,
  resetUrl: string,
  userName?: string | null,
): string {
  const phone = normalizeWhatsAppPhone(userPhone)
  if (phone.length < 10) return ''
  const greeting = userName?.trim() ? `السلام عليكم ${userName.trim()}،` : 'السلام عليكم،'
  const message = [
    greeting,
    'ده رابط استعادة كلمة مرور حسابك في ASTAR:',
    resetUrl,
    'الرابط صالح لمدة ساعتين ويُستخدم مرة واحدة بس. لو ما طلبتيش استعادة كلمة المرور، تجاهلي الرسالة دي.',
  ].join('\n')
  return buildWhatsAppUrl(phone, message)
}
