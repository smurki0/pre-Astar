import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { checkRateLimit } from '@/lib/security'
import { getSiteOriginFromRequest } from '@/lib/seo'
import {
  generateResetToken,
  isMissingResetTableError,
  RESET_TOKEN_TTL_MS,
} from '@/lib/password-reset'

// POST /api/admin/users/[id]/password-reset
// Issue a one-time password-reset link for a customer. The admin sends it
// over WhatsApp (the customer asked for it there). Only the token's SHA-256
// hash is stored; the raw link is returned once, in this response, and is
// never logged. Issuing a new link invalidates any previous unused ones.
// CSRF is enforced by the proxy for every /api/admin mutation.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin(request)
  if (authResult instanceof NextResponse) return authResult

  // A reset link is a credential: cap how many one admin can mint.
  const rate = checkRateLimit(`password-reset:${authResult.id}`, 20, 60 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'تم إنشاء روابط كثيرة في وقت قصير. حاول مرة أخرى بعد قليل.' },
      { status: 429 },
    )
  }

  try {
    const { id } = await params
    const user = await db.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, phone: true, isBlocked: true },
    })
    if (!user) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 })
    }
    if (user.isBlocked) {
      return NextResponse.json(
        { error: 'هذا الحساب محظور. فكّ الحظر أولًا ثم أنشئ رابط الاستعادة.' },
        { status: 400 },
      )
    }

    const { token, tokenHash } = generateResetToken()
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
    const now = new Date()

    await db.$transaction([
      // Only the newest link stays valid.
      db.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      }),
      db.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
      }),
    ])

    const resetUrl = `${getSiteOriginFromRequest(request)}/reset-password?token=${encodeURIComponent(token)}`

    return NextResponse.json(
      {
        resetUrl,
        expiresAt: expiresAt.toISOString(),
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (isMissingResetTableError(error)) {
      // The Vercel build never runs migrations; until this one is applied
      // the feature cannot work. Say so plainly instead of a bare 500.
      console.error('Password reset table missing: run prisma migrate deploy')
      return NextResponse.json(
        {
          error:
            'جدول روابط الاستعادة (PasswordResetToken) غير موجود في قاعدة البيانات بعد. شغّل الـ migration أولًا: npx prisma migrate deploy',
        },
        { status: 503 },
      )
    }
    console.error('Error creating password reset link:', error)
    return NextResponse.json(
      { error: 'فشل إنشاء رابط الاستعادة. حاول مرة أخرى.' },
      { status: 500 },
    )
  }
}
