'use client'

import * as React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnnouncementBarProps {
  messages: string[]
  intervalMs: number
  isRTL: boolean
}

/**
 * Rotating top announcement bar. Messages cross-fade/slide smoothly,
 * rotation pauses on hover/focus, dots jump to a message, and the bar
 * keeps a fixed height so the page never shifts while rotating.
 */
export function AnnouncementBar({ messages, intervalMs, isRTL }: AnnouncementBarProps) {
  const [index, setIndex] = React.useState(0)
  const [paused, setPaused] = React.useState(false)
  const reduceMotion = useReducedMotion()

  const count = messages.length
  const active = count > 0 ? index % count : 0

  // Restart from the first message when the list itself changes
  // (language switch or admin edit).
  const messagesKey = messages.join('\n')
  React.useEffect(() => {
    setIndex(0)
  }, [messagesKey])

  React.useEffect(() => {
    if (paused || reduceMotion || count <= 1) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [paused, reduceMotion, count, intervalMs, active])

  if (count === 0) return null

  const slide = reduceMotion ? 0 : 14

  return (
    <div
      className="relative overflow-hidden bg-gradient-to-l from-[#8a5a5a] via-[#b98a8a] to-[#8a5a5a] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-label={isRTL ? 'إعلانات المتجر' : 'Store announcements'}
    >
      {/* soft sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.18),transparent_65%)]"
      />
      <div className="relative mx-auto flex h-11 max-w-7xl items-center justify-center px-12 sm:h-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${active}-${messages[active]}`}
            initial={{ opacity: 0, y: slide }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -slide }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2 text-center text-[11px] font-medium leading-snug sm:text-sm"
            aria-live="off"
          >
            <Sparkles className="hidden h-3.5 w-3.5 shrink-0 opacity-80 sm:block" aria-hidden />
            <span className="line-clamp-2">{messages[active]}</span>
          </motion.p>
        </AnimatePresence>

        {count > 1 && (
          <div
            className={cn(
              'absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5',
              isRTL ? 'left-3 sm:left-4' : 'right-3 sm:right-4',
            )}
          >
            {messages.map((message, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={
                  isRTL ? `إعلان ${i + 1}: ${message}` : `Announcement ${i + 1}: ${message}`
                }
                aria-current={i === active}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  i === active ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75',
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
