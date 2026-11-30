'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LOGO_PATH, LOGO_TRANSFORM, LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_ANCHORS } from './brain-routes'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The ink thread under the headline's accent words. It is one line with the
 * small brain at its end: the thread runs under the words, turns up and
 * enters the mark at its leftmost ink point travelling along the outline's
 * own direction there (vertical), and narrows to the outline's stroke width,
 * so line and brain read as a single stroke. Measured in px from the words,
 * so the brain is never distorted. Drawn once on load (CSS in globals).
 */
const [VBX, VBY, , VBH] = LOGO_VIEWBOX.split(' ').map(Number)
const [TX, TY] = LOGO_TRANSFORM.match(/-?[\d.]+/g)!.map(Number)
/** Leftmost ink point of the mark (logo coordinates). */
const ENTRY = BRAIN_ANCHORS.L[1]
/** Outline stroke width of the mark, in logo units (measured on the official path). */
const INK = 26

export function HeroThread() {
  const ref = useRef<SVGSVGElement>(null)
  const [g, setG] = useState<{ w: number; h: number; d: string; brain: string; ink: number } | null>(null)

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
      // the brain sits past the full stop; its leftmost point a little above the thread
      const ex = W + F * 0.42
      const ey = baseY - F * 0.12
      const bx = ex - (ENTRY[0] - VBX) * s
      const by = ey - (ENTRY[1] - VBY) * s
      // thread: a slow wave under the words, then a turn that arrives going straight up
      const d = [
        `M0,${(baseY + F * 0.02).toFixed(1)}`,
        `C${(W * 0.28).toFixed(1)},${(baseY - F * 0.05).toFixed(1)} ${(W * 0.5).toFixed(1)},${(baseY + F * 0.07).toFixed(1)} ${(W * 0.72).toFixed(1)},${baseY.toFixed(1)}`,
        `S${(ex - F * 0.02).toFixed(1)},${(ey + F * 0.3).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`,
      ].join(' ')
      setG({
        w: ex + (1170 - ENTRY[0]) * s + 4,
        h: by + H + 4,
        d,
        brain: `translate(${bx.toFixed(2)} ${by.toFixed(2)}) scale(${s.toFixed(5)}) translate(${-VBX + TX} ${-VBY + TY})`,
        ink: INK * s,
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
    >
      {g && (
        <>
          {/* full length at the outline's own width, so it meets the brain as one stroke */}
          <path d={g.d} pathLength={1} className="hero-thread-line" style={{ strokeWidth: g.ink }} />
          {/* the body a touch heavier, stepping down to the outline's width before the brain (taper) */}
          {[[0.66, 1.9], [0.76, 1.75], [0.84, 1.6], [0.9, 1.45]].map(([len, w]) => (
            <path key={len} d={g.d} pathLength={1} className="hero-thread-line hero-thread-body" style={{ strokeWidth: Math.max(g.ink, w), strokeDasharray: `${len} 2` }} />
          ))}
          <path d={LOGO_PATH} transform={g.brain} fillRule="evenodd" className="hero-thread-mark" />
        </>
      )}
    </svg>
  )
}
