'use client'

import { useRef, useState } from 'react'
import { INTEGRATIONS, SOURCE_CATEGORIES } from './integrations'

/**
 * The integrations as a macOS Dock spanning the screen: app tiles on a frosted shelf, the
 * pointer magnifies the tile under it and its neighbours (the Dock's
 * magnification), with the name above. Every logo is one the site names.
 */
const CLOUD = SOURCE_CATEGORIES.find((c) => c.id === 'logs')!.items.map((i) => ({ src: i.icon!, dark: i.iconDark, name: i.label }))
const APPS: { src: string; dark?: string; name: string }[] = [...INTEGRATIONS.map((l) => ({ src: l.src, name: l.name })), ...CLOUD]
const BASE = 48, MAX = 76, REACH = 120

export function IntegrationsDock() {
  const shelf = useRef<HTMLDivElement>(null)
  const [mx, setMx] = useState<number | null>(null)
  const size = (i: number) => {
    if (mx === null || !shelf.current) return BASE
    const el = shelf.current.children[i] as HTMLElement
    const c = el.offsetLeft + el.offsetWidth / 2
    const d = Math.abs(mx - c)
    return d > REACH ? BASE : BASE + (MAX - BASE) * Math.cos((d / REACH) * (Math.PI / 2))
  }
  return (
    <div className="relative left-1/2 flex w-screen -translate-x-1/2 flex-col items-center px-4 sm:px-6">
      <div className="dock relative flex h-[72px] w-full items-end rounded-[22px] pb-2.5" role="group" aria-labelledby="dock-label">
      {/* the Dock says what it holds: a label on its left end, set off by the Dock's own divider */}
      <div className="flex h-full shrink-0 items-center gap-4 self-stretch pl-5 pt-2.5 sm:pl-6">
        <span id="dock-label" className="text-[13px] font-medium text-foreground">Integrations</span>
        <span className="dock-sep h-10 w-px" aria-hidden="true" />
      </div>
      <div
        ref={shelf}
        onMouseMove={(e) => setMx(e.clientX - shelf.current!.getBoundingClientRect().left)}
        onMouseLeave={() => setMx(null)}
        className="relative flex h-full min-w-0 flex-1 items-end justify-around gap-2 px-4"
      >
        {APPS.map((a, i) => {
          const s = size(i)
          return (
            <div key={a.name} className="dock-item group relative flex flex-col items-center" style={{ width: s }}>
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
      </div>
    </div>
  )
}
