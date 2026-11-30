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
 * so the brain is never distorted. Drawn once on load like a pencil: the line,
 * then the mark's outline in the same stroke, then its ink (CSS in globals).
 */
const [VBX, VBY, , VBH] = LOGO_VIEWBOX.split(' ').map(Number)
const [TX, TY] = LOGO_TRANSFORM.match(/-?[\d.]+/g)!.map(Number)
/** Leftmost ink point of the mark (logo coordinates). */
const ENTRY = BRAIN_ANCHORS.L[1]
/** Outline stroke width of the mark, in logo units (measured on the official path). */
const INK = 26
/** Re-start a closed contour ("M p C … C … Z") at its vertex nearest (x, y), so the pencil
 *  begins writing where the thread arrives. */
function startAt(d: string, x: number, y: number) {
  const segs = d.replace(/^M[^C]*/, '').replace(/Z\s*$/, '').split('C').map((c) => c.trim()).filter(Boolean)
  const end = (c: string) => c.split(/[\s,]+/).slice(-2).map(Number)
  let k = 0, best = Infinity
  segs.forEach((c, i) => { const [ex, ey] = end(c); const dd = (ex - x) ** 2 + (ey - y) ** 2; if (dd < best) { best = dd; k = i } })
  const [sx, sy] = end(segs[k])
  return `M${sx},${sy} ` + [...segs.slice(k + 1), ...segs.slice(0, k + 1)].map((c) => `C${c}`).join(' ') + ' Z'
}
/** The mark's contours, written one after another like a pencil; each gets a share of the
 *  writing time by its length (path text length is a close proxy, the commands are uniform). */
const PENCIL_S = 1.5
const CONTOURS = (() => {
  const parts = LOGO_PATH.split(/(?=M)/).map((d) => d.trim()).filter(Boolean)
  parts[0] = startAt(parts[0], ENTRY[0] - TX, ENTRY[1] - TY)
  const total = parts.reduce((n, d) => n + d.length, 0)
  let at = 0
  return parts.map((d) => {
    const dur = (d.length / total) * PENCIL_S
    const c = { d, delay: at, dur }
    at += dur
    return c
  })
})()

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
          <g transform={g.brain}>
            {/* the ink, filled in once the outline is written */}
            <path d={LOGO_PATH} fillRule="evenodd" className="hero-thread-mark" />
            {CONTOURS.map((c, i) => (
              <path key={i} d={c.d} pathLength={1} className="hero-thread-pencil" style={{ ['--pd' as string]: `${c.delay.toFixed(3)}s`, ['--pl' as string]: `${c.dur.toFixed(3)}s` }} />
            ))}
          </g>
        </>
      )}
    </svg>
  )
}
