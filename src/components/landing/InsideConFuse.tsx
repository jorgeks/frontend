'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_ANCHORS } from './brain-routes'
import { featureGroups } from './LandingFeatures'
import { BrainField } from './BrainField'
import { LearnMore } from './LearnMore'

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

export function InsideConFuse({ compact = false }: { compact?: boolean } = {}) {
  const box = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<string[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [hover, setHover] = useState(-1)

  const left = group.features.slice(0, 3)
  const right = group.features.slice(3)

  useIso(() => {
    const measure = () => {
      const b = box.current, m = mark.current?.querySelector('svg')
      if (!b || !m) return
      if (compact || window.innerWidth < 1024) { setLines([]); return }
      const br = b.getBoundingClientRect()
      const mr = m.getBoundingClientRect()
      const [vbX, vbY, vbW] = LOGO_VIEWBOX.split(' ').map(Number)
      const k = mr.width / vbW
      const toBox = ([x, y]: readonly [number, number]) => [mr.left - br.left + (x - vbX) * k, mr.top - br.top + (y - vbY) * k]
      const next = cards.current.map((el, i) => {
        if (!el) return ''
        const r = el.getBoundingClientRect()
        const onLeft = i < 3
        const [x2, y2] = toBox(onLeft ? BRAIN_ANCHORS.L[i] : BRAIN_ANCHORS.R[i - 3])
        const x1 = onLeft ? r.right - br.left : r.left - br.left
        const y1 = r.top - br.top + r.height / 2
        const mx = (x1 + x2) / 2
        return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
      })
      setSize({ w: br.width, h: br.height })
      setLines(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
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
      <h3 className="mb-1.5 font-sans text-[15px] font-normal tracking-[-0.01em]">{f.title}</h3>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">{f.description}</p>
    </div>
  )

  return (
    <div ref={ref} data-testid="feature-group-intelligence" className="flex h-full flex-col justify-center py-4">
      <div className="zin-head mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-16 xl:mb-8">
        <div>
          <p className="eyebrow mb-3 text-subtle">{group.label}</p>
          <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-4xl">{group.title}</h2>
        </div>
        <p className="max-w-md text-lg leading-relaxed text-muted-foreground">{group.subtitle}</p>
      </div>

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
        <div className="relative grid gap-3 sm:grid-cols-2 lg:col-start-1 lg:row-start-1 lg:grid-cols-1 lg:gap-4">
          {left.map((f, i) => card(f, i))}
        </div>
        <div className="relative grid gap-3 sm:grid-cols-2 lg:col-start-3 lg:row-start-1 lg:grid-cols-1 lg:gap-4">
          {right.map((f, i) => card(f, i + 3))}
        </div>
        </>)}
      </div>
      {compact && (
        <p className="zin-head mt-6 text-center">
          <LearnMore href="/docs/core-concepts" />
        </p>
      )}
    </div>
  )
}
