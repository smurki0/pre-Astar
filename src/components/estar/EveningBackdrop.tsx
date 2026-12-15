'use client'

import { Moon, Sparkle, Star, Diamond } from 'lucide-react'

/**
 * Evening theme backdrop: delicate gold symbols (crescents, stars,
 * sparkles, arabesque diamonds) drifting over the burgundy draped
 * background. Purely decorative: pointer-events-none, clearly visible but soft,
 * hidden in light mode and whenever the winter theme is active
 * (see globals.css). Animation is disabled for reduced-motion users.
 */
const SYMBOLS = [
  { Icon: Moon, top: '6%', insetInlineStart: '4%', size: 34, opacity: 0.36, duration: 26, delay: 0 },
  { Icon: Sparkle, top: '12%', insetInlineStart: '87%', size: 22, opacity: 0.4, duration: 18, delay: 2 },
  { Icon: Star, top: '22%', insetInlineStart: '13%', size: 17, opacity: 0.3, duration: 22, delay: 4 },
  { Icon: Diamond, top: '30%', insetInlineStart: '77%', size: 20, opacity: 0.29, duration: 24, delay: 1 },
  { Icon: Sparkle, top: '42%', insetInlineStart: '5%', size: 20, opacity: 0.35, duration: 20, delay: 6 },
  { Icon: Moon, top: '52%', insetInlineStart: '91%', size: 27, opacity: 0.3, duration: 30, delay: 3 },
  { Icon: Star, top: '63%', insetInlineStart: '21%', size: 15, opacity: 0.29, duration: 19, delay: 5 },
  { Icon: Diamond, top: '71%', insetInlineStart: '63%', size: 17, opacity: 0.27, duration: 25, delay: 7 },
  { Icon: Sparkle, top: '80%', insetInlineStart: '9%', size: 22, opacity: 0.37, duration: 21, delay: 2 },
  { Icon: Star, top: '88%', insetInlineStart: '83%', size: 19, opacity: 0.32, duration: 23, delay: 8 },
  { Icon: Diamond, top: '16%', insetInlineStart: '45%', size: 15, opacity: 0.24, duration: 27, delay: 9 },
  { Icon: Sparkle, top: '58%', insetInlineStart: '39%', size: 15, opacity: 0.24, duration: 17, delay: 4 },
  { Icon: Moon, top: '36%', insetInlineStart: '58%', size: 20, opacity: 0.22, duration: 28, delay: 6 },
  { Icon: Star, top: '8%', insetInlineStart: '64%', size: 14, opacity: 0.27, duration: 20, delay: 1 },
  { Icon: Diamond, top: '90%', insetInlineStart: '34%', size: 15, opacity: 0.26, duration: 24, delay: 3 },
  { Icon: Sparkle, top: '68%', insetInlineStart: '90%', size: 17, opacity: 0.32, duration: 19, delay: 7 },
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
          className="absolute text-[#e8c987] [filter:drop-shadow(0_0_5px_rgba(217,180,92,0.32))] motion-safe:animate-[evening-drift_ease-in-out_infinite_alternate]"
          style={{
            top,
            insetInlineStart,
            opacity,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
          }}
        >
          <Icon style={{ width: size, height: size }} strokeWidth={1.5} fill="currentColor" fillOpacity={0.22} />
        </span>
      ))}
    </div>
  )
}
