import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

// POST /api/auth/register
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    // Basic validation (types + length caps: unbounded fields are a cheap
    // way to bloat the DB / make bcrypt chew on a megabyte-long password)
    if (!name || !email || !phone || !password) {
      return NextResponse.json({ error: 'جميع الحقول مطلوبة' }, { status: 400 })
    }
    if (name.length > 100 || email.length > 254 || phone.length > 20 || password.length > 128) {
      return NextResponse.json({ error: 'بيانات غير صالحة' }, { status: 400 })
    }

    // Email format simple check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'بريد إلكتروني غير صالح' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' }, { status: 400 })
    }

    // Check for existing user (case-insensitive: emails are stored lowercase)
    const existing = await db.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    })
    if (existing) {
      return NextResponse.json({ error: 'يوجد حساب بهذا البريد الإلكتروني بالفعل' }, { status: 409 })
    }

    // Hash password
    const hashed = await hashPassword(password)

    // Create user
    const user = await db.user.create({
      data: {
        name,
        email,
        phone,
        password: hashed,
        role: 'customer',
        emailVerified: false,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
      },
    })

    return NextResponse.json({ success: true, user })
  } catch (err) {
    console.error('Registration error:', err)
    return NextResponse.json({ error: 'خطأ في إنشاء الحساب' }, { status: 500 })
  }
}
