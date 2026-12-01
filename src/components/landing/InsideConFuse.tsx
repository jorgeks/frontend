'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_ANCHORS } from './brain-routes'
import { featureGroups } from './LandingFeatures'
import { BrainField } from './BrainField'
import { LearnMore } from './LearnMore'
import { MenuBar } from './MenuBar'
import { IntegrationsDock } from './IntegrationsDock'
import { Clock, Layers, Link2, Network, Package, Search, type LucideIcon } from 'lucide-react'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Same taper as the hero's tentacles: thicker where the line meets the brain. */
const TAPER: [number, number][] = [[0.45, 1.8], [0.22, 2.5], [0.09, 3.3]]

/**
 * The zoom's end frame: the ConFuse mark, with the Intelligence Layer
 * feature cards (the catalogue's copy, verbatim) wired to it by the hero's
 * lines: three on the left ink points, three on the right. Hovering a card
 * lights its line. Phones stack the cards under the mark, without lines.
 */
const group = featureGroups.find((g) => g.id === 'intelligence')!

/** A macOS app-style icon per card: glyph and tile colour. */
const APP_ICON: Record<string, [LucideIcon, string]> = {
  'knowledge-graph': [Network, '#5E5CE6'],
  'embeddings': [Layers, '#0A84FF'],
  'hybrid-retrieval': [Search, '#30B0C7'],
  'cross-source-links': [Link2, '#FF9F0A'],
  'context-capsules': [Package, '#BF5AF2'],
  'temporal-links': [Clock, '#FF375F'],
}
/** Wallpaper behind the Knowledge Layer window (kept different from the demo's). */
export const KL_WALL = 'dune'

export function InsideConFuse({ compact = false }: { compact?: boolean } = {}) {
  const box = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<string[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [hover, setHover] = useState(-1)

  // Pinned inside the zoom the frame has one viewport of height: when the desktop (menu bar,
  // window, Dock) would not fit, step the spacing down (data-fit 1, then 2) instead of clipping the Dock.
  useIso(() => {
    const root = ref.current
    if (!root || !root.closest('.zoom-end')) return
    const fit = () => {
      const desk = root.querySelector<HTMLElement>('.kl-desk')
      const over = () => root.scrollHeight > root.clientHeight + 1 || (!!desk && desk.scrollHeight > desk.clientHeight + 1)
      let lvl = 0
      root.dataset.fit = '0'
      root.style.removeProperty('--kl-zoom')
      while (lvl < 2 && over()) root.dataset.fit = String(++lvl)
      // still too tall (very short windows): scale the desktop down as a whole, like a smaller screen
      if (desk && over()) {
        root.dataset.fit = '3'
        let z = 1
        for (let k = 0; k < 3 && over(); k++) {
          z *= Math.max(0.5, desk.clientHeight / desk.scrollHeight) * 0.99
          root.style.setProperty('--kl-zoom', z.toFixed(3))
        }
      }
      window.dispatchEvent(new Event('kl-fit'))
    }
    fit()
    // fonts, images and the line layout settle after mount: refit when the window's content changes size
    let raf = 0
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit) })
    const win = root.querySelector('.zin-win > .kl-body > div')
    if (win) ro.observe(win)
    window.addEventListener('resize', fit)
    return () => { ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('resize', fit) }
  }, [])

  const left = group.features.slice(0, 3)
  const right = group.features.slice(3)

  useIso(() => {
    const measure = () => {
      const b = box.current, m = mark.current?.querySelector('svg')
      if (!b || !m) return
      if (compact || window.innerWidth < 1024) { setLines([]); return }
      const br = b.getBoundingClientRect()
      const mr = m.getBoundingClientRect()
      // screen px -> the box's own px (they differ when the desktop is scaled down to fit, data-fit 3)
      const u = br.width ? b.offsetWidth / br.width : 1
      const [vbX, vbY, vbW] = LOGO_VIEWBOX.split(' ').map(Number)
      const k = mr.width / vbW
      const toBox = ([x, y]: readonly [number, number]) => [(mr.left - br.left + (x - vbX) * k) * u, (mr.top - br.top + (y - vbY) * k) * u]
      const next = cards.current.map((el, i) => {
        if (!el) return ''
        const r = el.getBoundingClientRect()
        const onLeft = i < 3
        const [x2, y2] = toBox(onLeft ? BRAIN_ANCHORS.L[i] : BRAIN_ANCHORS.R[i - 3])
        const x1 = (onLeft ? r.right - br.left : r.left - br.left) * u
        const y1 = (r.top - br.top + r.height / 2) * u
        const mx = (x1 + x2) / 2
        return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
      })
      setSize({ w: b.offsetWidth, h: b.offsetHeight })
      setLines(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    window.addEventListener('resize', measure)
    window.addEventListener('kl-fit', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); window.removeEventListener('kl-fit', measure) }
  }, [])

  const card = (f: (typeof group.features)[number], i: number) => (
    <div
      key={f.id}
      ref={(el) => { cards.current[i] = el }}
      data-testid={`feature-${f.id}`}
      onMouseEnter={() => setHover(i)}
      onMouseLeave={() => setHover(-1)}
      className="zin-card cf-card rounded-[12px] border border-border bg-card p-4 shadow-card"
      style={{ cursor: 'default', ['--i' as string]: i % 3 + (i < 3 ? 0 : 0.5) }}
      data-on={hover === i}
    >
      <h3 className="mb-1.5 flex items-center gap-2 font-sans text-[15px] font-normal tracking-[-0.01em]">
        {(() => { const [I, c] = APP_ICON[f.id]; return (
          <span className="app-icon inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px]" style={{ background: c }} aria-hidden="true">
            <I className="h-[13px] w-[13px] text-white" strokeWidth={2.2} />
          </span>
        ) })()}
        {f.title}
      </h3>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">{f.description}</p>
    </div>
  )

  return (
    <div ref={ref} data-testid="feature-group-intelligence" className="flex h-full flex-col justify-center py-4">
      <div className="kl-top zin-head mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-16 xl:mb-8">
        <div>
          <p className="eyebrow mb-3 text-subtle">{group.label}</p>
          <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-4xl">{group.title}</h2>
        </div>
        <p className="max-w-md text-lg leading-relaxed text-muted-foreground">{group.subtitle}</p>
      </div>

      {/* the layer as a macOS window on its own wallpaper */}
      <div className="kl-desk relative overflow-hidden rounded-[22px] px-3 pb-3 pt-11 sm:px-6 sm:pt-12 lg:px-9 lg:pt-14">
      <div className="kl-wall zin-wall pointer-events-none absolute inset-0" data-wall={KL_WALL} aria-hidden="true" />
      <MenuBar className="zin-wall absolute inset-x-0 top-0" />
      <div className="frame zin-win relative overflow-hidden bg-card">
        <div className="window-bar relative bg-card/70">
          <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="pointer-events-none absolute inset-x-0 text-center text-[13px] text-muted-foreground">{group.label}</span>
        </div>
        <div className="kl-body p-4 sm:p-6 lg:p-7">
      <div ref={box} className="relative grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <svg className="pointer-events-none absolute inset-0 hidden lg:block" width={size.w} height={size.h} viewBox={`0 0 ${size.w || 1} ${size.h || 1}`} aria-hidden="true">
          {lines.map((d, i) => d && (
            <g key={i} className="zin-line" style={{ ['--i' as string]: i % 3 + (i < 3 ? 0 : 0.5) }}>
              <path d={d} pathLength={100} fill="none" className="cf-line zin-draw" data-lit={hover === i} />
              {TAPER.map(([len, w]) => (
                <path key={len} d={d} pathLength={1} fill="none" strokeWidth={w} strokeLinecap="round" strokeDasharray={`${len} 2`} strokeDashoffset={-(1 - len)} className="cf-line zin-taper" data-lit={hover === i} />
              ))}
            </g>
          ))}
        </svg>

        <div ref={mark} data-zoom-dest data-inside={hover >= 0} className="zin-mark relative order-first mx-auto w-[min(70%,300px)] text-foreground lg:order-none lg:col-start-2 lg:row-start-1 lg:w-[min(100%,calc((100vh-64px)*0.5*1.175))]">
          <LogoMark className="h-auto w-full" />
          <BrainField
            mode={hover >= 0 ? group.features[hover].id : null}
            anchor={hover < 0 ? null : hover < 3 ? { x: BRAIN_ANCHORS.L[hover][0], y: BRAIN_ANCHORS.L[hover][1] } : { x: BRAIN_ANCHORS.R[hover - 3][0], y: BRAIN_ANCHORS.R[hover - 3][1] }}
          />
        </div>
        {!compact && (<>
        <div className="kl-col relative grid gap-3 sm:grid-cols-2 lg:col-start-1 lg:row-start-1 lg:grid-cols-1 lg:gap-4">
          {left.map((f, i) => card(f, i))}
        </div>
        <div className="kl-col relative grid gap-3 sm:grid-cols-2 lg:col-start-3 lg:row-start-1 lg:grid-cols-1 lg:gap-4">
          {right.map((f, i) => card(f, i + 3))}
        </div>
        </>)}
      </div>
        </div>
      </div>
      {/* the desktop's Dock: the integrations, as the apps of this Mac */}
      <div className="zin-wall relative z-10 mt-3 flex justify-center"><IntegrationsDock /></div>
      </div>
      {/* the caption hangs from the desktop's bottom edge like the iPhone's notch, upside down */}
      <div className="zin-wall flex justify-center">
        <span className="kl-notch relative rounded-b-[14px] px-5 pb-1.5 pt-1 text-[13px] text-muted-foreground">Integrations</span>
      </div>
      {compact && (
        <p className="zin-head mt-6 text-center">
          <LearnMore href="/docs/core-concepts" />
        </p>
      )}
    </div>
  )
}
