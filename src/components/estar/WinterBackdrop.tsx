'use client'

import * as React from 'react'
import { useSiteSettings } from '@/hooks/useSiteSettings'

/**
 * Winter scene for the hero.
 *
 * Layers, back to front:
 *   1. cool wash and two slow aurora glows
 *   2. ghost wordmarks (outlined, very low contrast)
 *   3. ghost shapes: soft drifts and thin rings
 *   4. falling snow, three speeds
 *   5. small twinkling frost sparks
 *   6. frost edge that softens the bottom of the hero
 *
 * Everything is decorative, aria-hidden and pointer-events-none. Animations are
 * pure transform/opacity and stop for users who ask for reduced motion.
 */
export function WinterBackdrop() {
  const { settings } = useSiteSettings()

  if (settings.winter_theme_enabled !== 'true') return null

  const en = (settings.winter_ghost_text_en || 'ASTAR').trim() || 'ASTAR'
  const ar = (settings.winter_ghost_text_ar || 'شتاء').trim() || 'شتاء'

  // Fixed, deterministic snow so server and client markup always match.
  // The site-wide layer already adds snow, so the hero keeps a lighter set.
  const flakes = Array.from({ length: 12 }, (_, i) => {
    const seed = (i * 37) % 100
    return {
      left: `${(i * 4.6 + (seed % 7)) % 99}%`,
      size: 2 + (i % 4),
      duration: 14 + (i % 5) * 4,
      delay: -(i % 11) * 1.7,
      opacity: 0.25 + ((i % 5) * 0.09),
      sway: i % 2 === 0,
    }
  })

  const sparks = [
    { x: '14%', y: '22%', s: 10, d: 0 },
    { x: '38%', y: '68%', s: 7, d: 1.4 },
    { x: '62%', y: '18%', s: 9, d: 2.6 },
    { x: '78%', y: '52%', s: 6, d: 0.8 },
    { x: '88%', y: '30%', s: 8, d: 3.2 },
  ]

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* 1. Cool wash + aurora */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#BFD8DA]/25 via-transparent to-[#0F1B1A]/45 dark:from-[#8FB6B3]/20 dark:to-black/60" />
      <div className="absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-[#9CC7C1]/20 blur-3xl animate-[winter-aurora_26s_ease-in-out_infinite_alternate] motion-reduce:animate-none" />
      <div className="absolute -right-32 bottom-[-6rem] h-[30rem] w-[30rem] rounded-full bg-[#B7CFE0]/20 blur-3xl animate-[winter-aurora_32s_ease-in-out_infinite_alternate-reverse] motion-reduce:animate-none" />

      {/* 2. Ghost wordmarks: outline only, half cut at the edges */}
      <span
        className="absolute -left-10 -top-6 rotate-[-7deg] text-[18vw] font-black leading-none tracking-[0.16em] text-transparent animate-[winter-drift_44s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
        style={{ WebkitTextStroke: '1px rgba(255,255,255,0.10)' }}
      >
        {en}
      </span>
      <span className="absolute -right-10 bottom-[-3vw] rotate-[5deg] text-[16vw] font-black leading-none tracking-[0.2em] text-white/[0.03]">
        {en}
      </span>
      <span className="absolute left-1/3 top-1/2 -translate-y-1/2 rotate-[-13deg] text-[10vw] font-light leading-none tracking-[0.42em] text-white/[0.08]">
        {ar}
      </span>

      {/* 3. Ghost shapes: drifts and thin rings */}
      <div className="absolute -left-24 top-1/4 h-[26rem] w-[26rem] rounded-full bg-white/[0.05] blur-3xl" />
      <div className="absolute -right-20 bottom-0 h-[20rem] w-[20rem] rounded-full bg-white/[0.04] blur-3xl" />
      <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border border-white/15" />
      <div className="absolute right-24 top-24 h-40 w-40 rounded-full border border-white/10" />
      <div className="absolute -left-10 bottom-10 h-56 w-56 rounded-full border border-white/[0.08]" />

      {/* 4. Falling snow, three speeds */}
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-[-6%] rounded-full bg-white motion-reduce:animate-none"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity * 0.5,
            animation: `${f.sway ? 'winter-fall-sway' : 'winter-fall'} ${f.duration}s linear infinite`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}

      {/* 5. Frost sparks */}
      {sparks.map((s, i) => (
        <span
          key={`s-${i}`}
          className="absolute text-white/40 animate-[winter-twinkle_7s_ease-in-out_infinite] motion-reduce:animate-none"
          style={{
            left: s.x,
            top: s.y,
            fontSize: s.s,
            animationDelay: `${s.d}s`,
            lineHeight: 1,
          }}
        >
          ✦
        </span>
      ))}

      {/* 6. Frost edge: softly joins the hero to the page below */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background/35 via-background/10 to-transparent" />

      {/* Slow frost line along the very bottom */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
    </div>
  )
}

export default WinterBackdrop
