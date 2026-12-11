'use client'

import * as React from 'react'
import { useSiteSettings } from '@/hooks/useSiteSettings'

/**
 * Winter theme layer for the hero section.
 *
 * It sits behind the hero text and in front of the hero image/overlay, and it
 * works with both the light and dark site themes because the hero itself is
 * dark. Everything here is decorative:
 *   - ghost wordmarks: the brand word repeated in very low opacity
 *   - ghost shapes: soft drifts, thin rings and small snow dots
 *
 * The admin enables it in Settings -> الثيم الشتوي. Disabled by default.
 * The layer is aria-hidden and does not catch pointer events.
 */
export function WinterBackdrop() {
  const { settings } = useSiteSettings()

  // The setting comes from the API as a string. Anything other than "true"
  // keeps the layer off.
  if (settings.winter_theme_enabled !== 'true') return null

  const en = (settings.winter_ghost_text_en || 'ASTAR').trim() || 'ASTAR'
  const ar = (settings.winter_ghost_text_ar || 'شتاء').trim() || 'شتاء'

  // Small, fixed snow dots. Fixed positions keep the layer calm and stop it
  // from looking random on every render.
  const dots = [
    { x: '8%', y: '18%', s: 3, o: '0.5' },
    { x: '16%', y: '62%', s: 2, o: '0.35' },
    { x: '24%', y: '34%', s: 4, o: '0.3' },
    { x: '31%', y: '78%', s: 2, o: '0.4' },
    { x: '42%', y: '12%', s: 3, o: '0.25' },
    { x: '49%', y: '55%', s: 2, o: '0.35' },
    { x: '58%', y: '26%', s: 4, o: '0.2' },
    { x: '64%', y: '70%', s: 3, o: '0.3' },
    { x: '72%', y: '42%', s: 2, o: '0.4' },
    { x: '80%', y: '16%', s: 3, o: '0.25' },
    { x: '86%', y: '58%', s: 4, o: '0.2' },
    { x: '92%', y: '30%', s: 2, o: '0.35' },
  ]

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Cool winter wash. Kept very light so product photos stay readable. */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-200/10 via-transparent to-slate-900/25 dark:from-sky-300/10 dark:via-transparent dark:to-black/35" />

      {/* Ghost wordmarks */}
      <span className="absolute -left-4 top-6 rotate-[-8deg] text-[18vw] font-black leading-none tracking-[0.18em] text-white/[0.06] dark:text-white/[0.05]">
        {en}
      </span>
      <span className="absolute -right-6 bottom-10 rotate-[6deg] text-[15vw] font-black leading-none tracking-[0.22em] text-white/[0.05] dark:text-white/[0.04]">
        {en}
      </span>
      <span className="absolute left-1/3 top-1/2 -translate-y-1/2 rotate-[-14deg] text-[9vw] font-light leading-none tracking-[0.4em] text-white/[0.07] dark:text-white/[0.06]">
        {ar}
      </span>

      {/* Ghost shapes: soft drifts */}
      <div className="absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-white/[0.05] blur-3xl dark:bg-white/[0.04]" />
      <div className="absolute -right-20 bottom-0 h-[22rem] w-[22rem] rounded-full bg-white/[0.04] blur-3xl dark:bg-white/[0.03]" />

      {/* Ghost shapes: thin rings */}
      <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border border-white/10 dark:border-white/[0.08]" />
      <div className="absolute right-24 top-24 h-40 w-40 rounded-full border border-white/[0.07] dark:border-white/[0.06]" />
      <div className="absolute -left-10 bottom-10 h-56 w-56 rounded-full border border-white/[0.06] dark:border-white/[0.05]" />

      {/* Ghost shapes: snow dots, gently drifting */}
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white animate-[winter-drift_18s_ease-in-out_infinite] motion-reduce:animate-none"
          style={{
            left: d.x,
            top: d.y,
            width: d.s,
            height: d.s,
            opacity: Number(d.o) * 0.5,
            animationDelay: `${i * 1.4}s`,
          }}
        />
      ))}
    </div>
  )
}

export default WinterBackdrop
