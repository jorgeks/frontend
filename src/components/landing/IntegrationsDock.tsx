'use client'

import { useEffect, useRef, useState } from 'react'
import { INTEGRATIONS, SOURCE_CATEGORIES } from './integrations'

/**
 * The integrations as the macOS Dock of the Knowledge Layer desktop: app tiles on a frosted shelf, the
 * pointer magnifies the tile under it and its neighbours (the Dock's
 * magnification), with the name above. Every logo is one the site names.
 */
const CLOUD = SOURCE_CATEGORIES.find((c) => c.id === 'logs')!.items.map((i) => ({ src: i.icon!, dark: i.iconDark, name: i.label }))
const APPS: { src: string; dark?: string; name: string }[] = [...INTEGRATIONS.map((l) => ({ src: l.src, name: l.name })), ...CLOUD]
const BASE = 32, MAX = 56, REACH = 96, GAP = 6
/** Follow speed per frame: the tiles ease towards their size instead of snapping, like the real Dock. */
const EASE = 0.28

/**
 * Magnification runs outside React: one rAF loop writes each tile's size straight to the DOM.
 * Distances are measured against the tiles' resting positions around the Dock's centre (which
 * doesn't move, the Dock being centred), so growing tiles never shift the target under the pointer.
 */
export function IntegrationsDock({ className = '' }: { className?: string }) {
  const shelf = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLDivElement | null)[]>([])
  const [small, setSmall] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setSmall(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const el = shelf.current
    if (!el || small) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const n = APPS.length
    const cur = new Array(n).fill(BASE)
    let mx: number | null = null
    let raf = 0
    const target = (i: number) => {
      if (mx === null) return BASE
      const c = (i - (n - 1) / 2) * (BASE + GAP)
      const d = Math.abs(mx - c)
      return d > REACH ? BASE : BASE + (MAX - BASE) * Math.cos((d / REACH) * (Math.PI / 2))
    }
    const frame = () => {
      raf = 0
      let moving = false
      for (let i = 0; i < n; i++) {
        const t = target(i)
        const next = reduced || Math.abs(t - cur[i]) < 0.2 ? t : cur[i] + (t - cur[i]) * EASE
        if (next !== t) moving = true
        if (next !== cur[i]) {
          cur[i] = next
          const it = items.current[i]
          if (it) it.style.setProperty('--s', `${next.toFixed(2)}px`)
        }
      }
      if (moving) raf = requestAnimationFrame(frame)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mx = e.clientX - (r.left + r.width / 2)
      kick()
    }
    const onLeave = () => { mx = null; kick() }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
      items.current.forEach((it) => it?.style.removeProperty('--s'))
    }
  }, [small])

  return (
    <div
      ref={shelf}
      className={`dock relative inline-flex h-[34px] max-w-full items-end gap-1 overflow-visible rounded-[14px] px-1.5 pb-1 sm:h-[44px] sm:gap-1.5 sm:rounded-[16px] sm:pb-1.5 ${className}`}
      style={{ ['--s0' as string]: `${small ? 26 : BASE}px` }}
      role="group"
      aria-label="Integrations"
    >
      {APPS.map((a, i) => (
        <div key={a.name} ref={(el) => { items.current[i] = el }} className="dock-item group relative flex shrink-0 flex-col items-center">
          <span className="dock-tip pointer-events-none absolute -top-8 whitespace-nowrap rounded-md px-2 py-0.5 text-xs">{a.name}</span>
          <span className="dock-tile flex items-center justify-center rounded-[22%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.src} alt={a.name} className={`h-[56%] w-[56%] object-contain ${/(github|notion)\.png$/.test(a.src) ? 'dark:invert-0 invert' : ''} ${a.dark ? 'dark:hidden' : ''}`} />
            {a.dark && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.dark} alt="" aria-hidden="true" className="hidden h-[56%] w-[56%] object-contain dark:block" />
            )}
          </span>
        </div>
      ))}
    </div>
  )
}
