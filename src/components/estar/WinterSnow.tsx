'use client'

import * as React from 'react'
import { useSiteSettings } from '@/hooks/useSiteSettings'

/**
 * Site-wide winter snow.
 *
 * A fixed, decorative background layer (z-[5], below the z-10 content
 * wrapper) so snow shows in background gaps only — never over products,
 * text or cards, matching the evening symbols rule. It is
 * pointer-events-none and aria-hidden, so it never blocks a click or a screen
 * reader. The admin dashboard is skipped.
 *
 * Flakes are generated from fixed numbers, not Math.random, so the server and
 * the client always agree.
 */
export function WinterSnow() {
  const { settings } = useSiteSettings()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => setMounted(true), [])

  const enabled = settings.winter_theme_enabled === 'true'
  const snowOn = settings.winter_snow_enabled !== 'false'
  const density = settings.winter_snow_density || 'normal'
  const isAdmin =
    mounted &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'admin'

  if (!mounted || !enabled || !snowOn || isAdmin) return null

  const count = density === 'light' ? 14 : density === 'heavy' ? 44 : 28

  const flakes = Array.from({ length: count }, (_, i) => {
    const seed = (i * 53) % 97
    return {
      left: `${(i * 3.7 + (seed % 11)) % 100}%`,
      size: 2 + (i % 3),
      duration: 18 + (i % 6) * 5,
      delay: -(i % 13) * 2.1,
      opacity: 0.18 + (i % 4) * 0.07,
      sway: i % 3 === 0,
      small: i % 2 === 0,
    }
  })

  return (
    <div
      aria-hidden="true"
      className="winter-snow-layer pointer-events-none fixed inset-0 z-[5] select-none overflow-hidden"
    >
      {flakes.map((f, i) => (
        <span
          key={i}
          className={[
            'winter-flake absolute top-[-4%] rounded-full bg-white motion-reduce:animate-none',
            f.small ? 'hidden sm:block' : '',
          ].join(' ')}
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animation: `${f.sway ? 'winter-fall-sway' : 'winter-fall'} ${f.duration}s linear infinite`,
            animationDelay: `${f.delay}s`,
            filter: 'blur(0.3px)',
          }}
        />
      ))}
    </div>
  )
}

export default WinterSnow
