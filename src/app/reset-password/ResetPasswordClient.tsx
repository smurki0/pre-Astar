'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  Snowflake,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { forgotPasswordWhatsAppUrl } from '@/lib/password-recovery'
import { cn } from '@/lib/utils'

/**
 * Set a new password from a one-time link an admin sent over WhatsApp.
 * Visual identity matches the polished login page (rose gradient, winter
 * theme switches to icy blue with snowflakes).
 */
export function ResetPasswordClient({ token }: { token: string }) {
  const { settings } = useSiteSettings()
  const reduceMotion = useReducedMotion()
  const winter = settings.winter_theme_enabled === 'true'
  const winterSnow = winter && settings.winter_snow_enabled !== 'false'

  const [password, setPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')
  const [done, setDone] = React.useState(false)

  const whatsappUrl = forgotPasswordWhatsAppUrl(settings.site_whatsapp, {})
  const hasToken = token.trim().length > 0

  const accentText = winter ? 'text-sky-700 dark:text-sky-300' : 'text-primary'
  const inputClass = cn(
    'h-12 ps-11 pe-12 text-base transition-shadow focus-visible:ring-2',
    winter ? 'focus-visible:ring-sky-400/60' : 'focus-visible:ring-primary/40',
  )
  const iconClass = cn(
    'pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2',
    winter ? 'text-sky-500' : 'text-primary/60',
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل')
      return
    }
    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ token, newPassword: password }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'الرابط غير صالح أو منتهي الصلاحية. اطلبي رابطًا جديدًا عبر واتساب.')
        return
      }
      setDone(true)
      // The link is spent; strip the token from the address bar/history.
      window.history.replaceState(null, '', '/reset-password')
    } catch {
      setError('حدث خطأ في الاتصال. حاولي مرة أخرى.')
    } finally {
      setLoading(false)
    }
  }

  const passwordField = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    show: boolean,
    toggle: () => void,
  ) => (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className="relative">
        <Lock className={iconClass} aria-hidden />
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
          required
          className={inputClass}
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </div>
  )

  return (
    <div className="container mx-auto px-4 py-10 sm:py-16">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto max-w-md"
      >
        <Card className={cn(
          'relative overflow-hidden rounded-3xl border shadow-xl',
          winter
            ? 'border-sky-200/70 shadow-sky-200/40 dark:border-sky-900/60 dark:shadow-sky-950/40'
            : 'border-[#b98a8a]/30 shadow-[#8a5a5a]/10',
        )}>
          <div
            aria-hidden
            className={cn(
              'h-2 w-full',
              winter
                ? 'bg-gradient-to-l from-[#123a5f] via-[#2e6ea6] to-sky-300'
                : 'bg-gradient-to-l from-[#8a5a5a] via-[#b98a8a] to-[#e3c8c8]',
            )}
          />
          {winterSnow && (
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-2 flex justify-between px-5 text-sky-300/70 dark:text-sky-700/70">
              <Snowflake className={cn('h-5 w-5', !reduceMotion && 'animate-pulse')} />
              <Snowflake className={cn('mt-3 h-4 w-4', !reduceMotion && 'animate-pulse')} />
              <Snowflake className={cn('h-6 w-6', !reduceMotion && 'animate-pulse')} />
            </div>
          )}
          <CardHeader className="px-6 pb-2 pt-8 text-center sm:px-8">
            <motion.div
              initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 20 }}
              className={cn(
                'mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ring-4',
                winter
                  ? 'bg-sky-100 text-sky-700 ring-sky-100/60 dark:bg-sky-900/40 dark:text-sky-300 dark:ring-sky-900/30'
                  : 'bg-[#8a5a5a]/10 text-[#8a5a5a] ring-[#b98a8a]/15',
              )}
            >
              {winter ? <Snowflake className="h-8 w-8" /> : <KeyRound className="h-8 w-8" />}
            </motion.div>
            <p className={cn('font-serif text-xl font-semibold tracking-tight', accentText)}>
              ASTAR <span className="text-muted-foreground">| أبو أنس</span>
            </p>
            <CardTitle className="pt-1 text-2xl">تعيين كلمة مرور جديدة</CardTitle>
            <p className="text-sm text-muted-foreground">
              اختاري كلمة مرور جديدة لحسابك، وبعدها سجّلي الدخول بيها على طول
            </p>
          </CardHeader>
          <CardContent className="px-6 pb-8 pt-4 sm:px-8">
            {done ? (
              <div className="space-y-5 text-center">
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-100 p-4 text-sm font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
                  تم تغيير كلمة المرور بنجاح
                </div>
                <Button asChild className={cn(
                  'h-12 w-full rounded-xl text-base font-semibold transition-all hover:shadow-lg',
                  winter
                    ? 'bg-gradient-to-l from-[#123a5f] to-[#2e6ea6] text-white hover:shadow-sky-300/40'
                    : 'bg-gradient-to-l from-[#8a5a5a] to-[#b98a8a] text-white hover:shadow-[#b98a8a]/40',
                )}>
                  <Link href="/?view=login">تسجيل الدخول</Link>
                </Button>
              </div>
            ) : !hasToken ? (
              <div className="space-y-5 text-center">
                <div
                  role="alert"
                  className="flex items-center justify-center gap-2 rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
                >
                  <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />
                  الرابط غير صالح أو منتهي الصلاحية.
                </div>
                <p className="text-sm text-muted-foreground">
                  اطلبي رابطًا جديدًا عبر واتساب وسنرسله لكِ، أو سجّلي الدخول لو فاكرة كلمة المرور.
                </p>
                {whatsappUrl && (
                  <Button asChild className="h-12 w-full rounded-xl bg-[#25d366] text-base font-semibold text-white hover:bg-[#1eb85a]">
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5" aria-hidden />
                      طلب رابط جديد عبر واتساب
                    </a>
                  </Button>
                )}
                <Button asChild variant="outline" className="h-12 w-full rounded-xl text-base">
                  <Link href="/?view=login">تسجيل الدخول</Link>
                </Button>
              </div>
            ) : (
              <>
                {error && (
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                    className="mb-4 flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {passwordField(
                    'reset-password',
                    'كلمة المرور الجديدة',
                    password,
                    setPassword,
                    showPassword,
                    () => setShowPassword((v) => !v),
                  )}
                  <p className="-mt-2 text-xs text-muted-foreground">8 أحرف على الأقل</p>
                  {passwordField(
                    'reset-confirm-password',
                    'تأكيد كلمة المرور الجديدة',
                    confirmPassword,
                    setConfirmPassword,
                    showConfirmPassword,
                    () => setShowConfirmPassword((v) => !v),
                  )}
                  <motion.div whileTap={reduceMotion ? undefined : { scale: 0.98 }}>
                    <Button
                      type="submit"
                      disabled={loading}
                      className={cn(
                        'h-12 w-full rounded-xl text-base font-semibold transition-all hover:shadow-lg',
                        winter
                          ? 'bg-gradient-to-l from-[#123a5f] to-[#2e6ea6] text-white hover:shadow-sky-300/40'
                          : 'bg-gradient-to-l from-[#8a5a5a] to-[#b98a8a] text-white hover:shadow-[#b98a8a]/40',
                      )}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                          جاري الحفظ...
                        </>
                      ) : 'حفظ كلمة المرور الجديدة'}
                    </Button>
                  </motion.div>
                </form>
                <p className="mt-5 text-center text-sm text-muted-foreground">
                  الرابط ده صالح لمدة ساعتين ويُستخدم مرة واحدة.
                  {whatsappUrl && (
                    <>
                      {' '}انتهت صلاحيته؟{' '}
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn('font-semibold hover:underline', accentText)}
                      >
                        اطلبي رابطًا جديدًا عبر واتساب
                      </a>
                    </>
                  )}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
