'use client'

import * as React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Snowflake, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnnouncementBarProps {
  messages: string[]
  intervalMs: number
  isRTL: boolean
  /** Winter theme: icy gradient + falling snowflakes. Off = normal rose bar. */
  winter?: boolean
  /** Snowflake animation inside the winter bar (winter_snow_enabled). */
  winterSnow?: boolean
}

/**
 * Rotating top announcement bar. Messages cross-fade/slide smoothly,
 * rotation pauses on hover/focus, dots jump to a message, and the bar
 * keeps a fixed height so the page never shifts while rotating.
 */
export function AnnouncementBar({ messages, intervalMs, isRTL, winter = false, winterSnow = true }: AnnouncementBarProps) {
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
      className={cn(
        'relative overflow-hidden text-white transition-colors duration-700',
        winter
          ? 'bg-gradient-to-l from-[#123a5f] via-[#2e6ea6] to-[#123a5f] dark:from-[#1d0a14] dark:via-[#57182c] dark:to-[#1d0a14] dark:text-[#f3e9dc]'
          : 'bg-gradient-to-l from-[#8a5a5a] via-[#b98a8a] to-[#8a5a5a] dark:from-[#2a0a12] dark:via-[#57182c] dark:to-[#2a0a12] dark:text-[#f3e9dc]',
      )}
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
      {/* Winter theme: gentle snowflakes drifting across the bar.
          Rendered only while the winter theme is on, so turning it off
          returns the bar to its exact normal look. */}
      {winter && winterSnow && !reduceMotion && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '6%', size: 12, delay: '0s', duration: '7s' },
            { left: '18%', size: 9, delay: '1.6s', duration: '9s' },
            { left: '34%', size: 13, delay: '0.8s', duration: '8s' },
            { left: '52%', size: 9, delay: '2.4s', duration: '10s' },
            { left: '68%', size: 12, delay: '0.4s', duration: '7.5s' },
            { left: '82%', size: 9, delay: '1.2s', duration: '9.5s' },
            { left: '93%', size: 13, delay: '2s', duration: '8.5s' },
          ].map((flake, i) => (
            <Snowflake
              key={i}
              className="absolute -top-4 text-white/70 motion-safe:animate-[announcement-snowfall_linear_infinite]"
              style={{
                left: flake.left,
                width: flake.size,
                height: flake.size,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
              }}
            />
          ))}
          <style>{`@keyframes announcement-snowfall {
            0% { transform: translateY(0) rotate(0deg); opacity: 0; }
            15% { opacity: 0.85; }
            85% { opacity: 0.85; }
            100% { transform: translateY(64px) rotate(160deg); opacity: 0; }
          }`}</style>
        </div>
      )}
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
            {winter ? (
              <Snowflake className="hidden h-3.5 w-3.5 shrink-0 text-sky-100 dark:text-[#e8c987] sm:block" aria-hidden />
            ) : (
              <Sparkles className="hidden h-3.5 w-3.5 shrink-0 opacity-80 sm:block" aria-hidden />
            )}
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
