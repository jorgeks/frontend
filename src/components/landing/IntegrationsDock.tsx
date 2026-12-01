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
const BASE = 44, MAX = 72, REACH = 110

export function IntegrationsDock({ className = '' }: { className?: string }) {
  const shelf = useRef<HTMLDivElement>(null)
  const [mx, setMx] = useState<number | null>(null)
  // phones: smaller tiles so all nine fit across the desktop
  const [base, setBase] = useState(BASE)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setBase(mq.matches ? 30 : BASE)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const size = (i: number) => {
    if (mx === null || !shelf.current || base !== BASE) return base
    const el = shelf.current.children[i] as HTMLElement
    const c = el.offsetLeft + el.offsetWidth / 2
    const d = Math.abs(mx - c)
    return d > REACH ? BASE : BASE + (MAX - BASE) * Math.cos((d / REACH) * (Math.PI / 2))
  }
  return (
    <div
      ref={shelf}
      onMouseMove={(e) => setMx(e.clientX - shelf.current!.getBoundingClientRect().left)}
      onMouseLeave={() => setMx(null)}
      className={`dock relative inline-flex h-[44px] sm:h-[60px] max-w-full items-end gap-1.5 overflow-visible rounded-[20px] px-2 pb-1.5 sm:gap-2 ${className}`}
      role="group"
      aria-label="Integrations"
    >
      {APPS.map((a, i) => {
        const s = size(i)
        return (
          <div key={a.name} className="dock-item group relative flex shrink-0 flex-col items-center" style={{ width: s }}>
            <span className="dock-tip pointer-events-none absolute -top-9 whitespace-nowrap rounded-md px-2 py-0.5 text-xs">{a.name}</span>
            <span className="dock-tile flex items-center justify-center rounded-[22%]" style={{ width: s, height: s }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.src} alt={a.name} className={`object-contain ${/(github|notion)\.png$/.test(a.src) ? 'dark:invert-0 invert' : ''} ${a.dark ? 'dark:hidden' : ''}`} style={{ width: s * 0.56, height: s * 0.56 }} />
              {a.dark && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.dark} alt="" aria-hidden="true" className="hidden object-contain dark:block" style={{ width: s * 0.56, height: s * 0.56 }} />
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}
