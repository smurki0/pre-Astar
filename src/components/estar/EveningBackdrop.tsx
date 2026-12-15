'use client'

import { Moon, Sparkle, Star, Diamond } from 'lucide-react'

/**
 * Evening theme backdrop: delicate gold symbols (crescents, stars,
 * sparkles, arabesque diamonds) drifting over the burgundy draped
 * background. Purely decorative: pointer-events-none, low opacity,
 * hidden in light mode and whenever the winter theme is active
 * (see globals.css). Animation is disabled for reduced-motion users.
 */
const SYMBOLS = [
  { Icon: Moon, top: '6%', insetInlineStart: '4%', size: 26, opacity: 0.2, duration: 26, delay: 0 },
  { Icon: Sparkle, top: '12%', insetInlineStart: '88%', size: 16, opacity: 0.22, duration: 18, delay: 2 },
  { Icon: Star, top: '22%', insetInlineStart: '14%', size: 12, opacity: 0.16, duration: 22, delay: 4 },
  { Icon: Diamond, top: '30%', insetInlineStart: '78%', size: 14, opacity: 0.15, duration: 24, delay: 1 },
  { Icon: Sparkle, top: '42%', insetInlineStart: '6%', size: 14, opacity: 0.18, duration: 20, delay: 6 },
  { Icon: Moon, top: '52%', insetInlineStart: '92%', size: 20, opacity: 0.14, duration: 30, delay: 3 },
  { Icon: Star, top: '63%', insetInlineStart: '22%', size: 11, opacity: 0.15, duration: 19, delay: 5 },
  { Icon: Diamond, top: '71%', insetInlineStart: '64%', size: 12, opacity: 0.14, duration: 25, delay: 7 },
  { Icon: Sparkle, top: '80%', insetInlineStart: '10%', size: 15, opacity: 0.2, duration: 21, delay: 2 },
  { Icon: Star, top: '88%', insetInlineStart: '84%', size: 13, opacity: 0.17, duration: 23, delay: 8 },
  { Icon: Diamond, top: '16%', insetInlineStart: '46%', size: 10, opacity: 0.12, duration: 27, delay: 9 },
  { Icon: Sparkle, top: '58%', insetInlineStart: '40%', size: 11, opacity: 0.12, duration: 17, delay: 4 },
] as const

export function EveningBackdrop() {
  return (
    <div
      aria-hidden
      className="evening-backdrop pointer-events-none fixed inset-0 z-[1] hidden overflow-hidden dark:block"
    >
      {SYMBOLS.map(({ Icon, top, insetInlineStart, size, opacity, duration, delay }, i) => (
        <span
          key={i}
          className="absolute text-[#d9b45c] motion-safe:animate-[evening-drift_ease-in-out_infinite_alternate]"
          style={{
            top,
            insetInlineStart,
            opacity,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
          }}
        >
          <Icon style={{ width: size, height: size }} strokeWidth={1.25} />
        </span>
      ))}
    </div>
  )
}
