'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_WALK } from './brain-walk'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The ink thread under the headline's accent words. It is a single pencil line:
 * it runs under the words, turns up into the small brain and keeps going,
 * writing the whole mark without lifting (BRAIN_WALK is the mark's centre line
 * as one walk). The line has the outline's own width, so the finished drawing
 * reads as the mark. Measured in px from the words, so the brain is never
 * distorted. Drawn once on load at a steady pace (CSS in globals).
 */
const [VBX, VBY, , VBH] = LOGO_VIEWBOX.split(' ').map(Number)
/** Where the walk starts: the mark's left edge (viewBox units). */
const ENTRY = BRAIN_WALK[0]
/** Outline stroke width of the mark, in logo units (measured on the official path). */
const INK = 26
/** Pencil speed, px per second, so the words and the brain are written at the same pace. */
const SPEED = 520

export function HeroThread() {
  const ref = useRef<SVGSVGElement>(null)
  const [g, setG] = useState<{ w: number; h: number; d: string; under: string; ink: number; f: number; t: number } | null>(null)

  useIso(() => {
    const svg = ref.current
    const host = svg?.parentElement
    if (!svg || !host) return
    const measure = () => {
      const W = host.offsetWidth
      const F = parseFloat(getComputedStyle(host).fontSize)
      const H = F * 0.62 // brain height
      const s = H / VBH
      const baseY = F * 0.06 // thread level, just under the descender-free baseline area
      // the brain sits past the full stop; the walk starts a little above the thread
      const ex = W + F * 0.42
      const ey = baseY - F * 0.12
      const bx = ex - (ENTRY[0] - VBX) * s
      const by = ey - (ENTRY[1] - VBY) * s
      const P = (x: number, y: number) => `${(bx + (x - VBX) * s).toFixed(1)},${(by + (y - VBY) * s).toFixed(1)}`
      // under the words: a slow wave, then a turn that arrives going straight up
      const under = [
        `M0,${(baseY + F * 0.02).toFixed(1)}`,
        `C${(W * 0.28).toFixed(1)},${(baseY - F * 0.05).toFixed(1)} ${(W * 0.5).toFixed(1)},${(baseY + F * 0.07).toFixed(1)} ${(W * 0.72).toFixed(1)},${baseY.toFixed(1)}`,
        `S${(ex - F * 0.02).toFixed(1)},${(ey + F * 0.3).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`,
      ].join(' ')
      // …and without lifting, the brain
      const d = under + ' L' + BRAIN_WALK.slice(1).map(([x, y]) => P(x, y)).join(' L')
      // share of the line that is under the words, for the heavier body and the timing
      const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      svg.appendChild(probe)
      probe.setAttribute('d', under)
      const lu = probe.getTotalLength()
      probe.setAttribute('d', d)
      const lt = probe.getTotalLength()
      probe.remove()
      setG({
        w: ex + (1170 - ENTRY[0]) * s + 4,
        h: by + H + 4,
        d,
        under,
        ink: INK * s,
        f: lu / lt,
        t: lt / SPEED,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(host)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  return (
    <svg
      ref={ref}
      className="hero-thread pointer-events-none absolute left-0 top-[calc(100%-0.04em)] overflow-visible"
      width={g?.w ?? 0}
      height={g?.h ?? 0}
      aria-hidden="true"
      style={g ? { ['--ht' as string]: `${g.t.toFixed(2)}s`, ['--hu' as string]: `${(g.t * g.f).toFixed(2)}s` } : undefined}
    >
      {g && (
        <>
          {/* one line, words then brain, at the outline's own width */}
          <path d={g.d} pathLength={1} className="hero-thread-line" style={{ strokeWidth: g.ink }} />
          {/* under the words the line is a touch heavier, stepping down to the outline's width before the brain */}
          {[[0.66, 1.9], [0.76, 1.75], [0.84, 1.6], [0.9, 1.45]].map(([len, w]) => (
            <path key={len} d={g.under} pathLength={1} className="hero-thread-line hero-thread-body" style={{ strokeWidth: Math.max(g.ink, w), strokeDasharray: `${len} 2` }} />
          ))}
        </>
      )}
    </svg>
  )
}
