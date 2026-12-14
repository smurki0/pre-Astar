import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { hashPassword } from '@/lib/auth'
import { checkRateLimit, getClientIP } from '@/lib/security'
import {
  hashResetToken,
  isMissingResetTableError,
  resetTokenMatches,
} from '@/lib/password-reset'

// One generic message for every token failure (unknown, expired, already
// used, blocked account): the response must not reveal which, and there is
// no account-enumeration surface because no email is accepted here.
const INVALID_LINK = 'الرابط غير صالح أو منتهي الصلاحية. اطلبي رابطًا جديدًا عبر واتساب.'

// POST /api/auth/reset-password - set a new password with a one-time token
// issued by an admin and delivered over WhatsApp.
export async function POST(request: NextRequest) {
  // Token guessing is infeasible (256-bit), but cap attempts per IP anyway.
  const rate = checkRateLimit(
    `reset-password:${getClientIP(request)}`,
    10,
    15 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'محاولات كثيرة. حاولي مرة أخرى بعد قليل.' },
      { status: 429 },
    )
  }

  // The endpoint carries no ambient authority (the token is the credential),
  // but reject cross-origin posts outright as cheap CSRF defence.
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host) {
    let originOk = false
    try {
      originOk = new URL(origin).host === host
    } catch {
      originOk = false
    }
    if (!originOk) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 403 })
    }
  }

  try {
    const body = await request.json().catch(() => null)
    const token = typeof body?.token === 'string' ? body.token.trim() : ''
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

    if (!token || token.length > 200) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 })
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل' },
        { status: 400 },
      )
    }

    const record = await db.passwordResetToken.findUnique({
      where: { tokenHash: hashResetToken(token) },
      select: {
        id: true,
        userId: true,
        tokenHash: true,
        expiresAt: true,
        usedAt: true,
        user: { select: { isBlocked: true } },
      },
    })

    const now = new Date()
    if (
      !record ||
      !resetTokenMatches(token, record.tokenHash) ||
      record.usedAt ||
      record.expiresAt <= now ||
      record.user.isBlocked
    ) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 })
    }

    // Hash before opening the transaction (bcrypt is slow; don't hold it).
    const hashed = await hashPassword(newPassword)

    // Claim the token atomically: the conditional update only succeeds for
    // the first request, so a link can never be replayed even concurrently.
    // In the same transaction set the password and kill every other
    // outstanding link for this user.
    const claimed = await db.$transaction(async (tx) => {
      const claim = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      })
      if (claim.count !== 1) return false
      await tx.user.update({
        where: { id: record.userId },
        data: { password: hashed },
      })
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      })
      return true
    })

    if (!claimed) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 })
    }

    return NextResponse.json(
      { success: true, message: 'تم تغيير كلمة المرور بنجاح' },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (isMissingResetTableError(error)) {
      // Migration not applied yet: stay generic to the public, log the cause.
      console.error('Password reset table missing: run prisma migrate deploy')
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 })
    }
    console.error('Error resetting password:', error)
    return NextResponse.json(
      { error: 'حدث خطأ. حاولي مرة أخرى بعد قليل.' },
      { status: 500 },
    )
  }
}
