'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LOGO_PATH, LOGO_TRANSFORM, LOGO_VIEWBOX } from '@/components/brand/logo-path'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The ink thread under the headline's accent words. It runs under the words with
 * a natural ease and turns up into the brain, and the mark itself arrives with a
 * soft fade as the line reaches it. Measured in px from the words, so the brain
 * is never distorted. Drawn once on load (CSS in globals).
 */
const [VBX, VBY, VBW, VBH] = LOGO_VIEWBOX.split(' ').map(Number)
/** Where the line meets the mark: its left edge (viewBox units). */
const ENTRY: [number, number] = [170.6, 647.1]
/** Average pen speed under the words, px per second (the ease does the rest). */
const SPEED = 330

export function HeroThread() {
  const ref = useRef<SVGSVGElement>(null)
  const [g, setG] = useState<{ w: number; h: number; d: string; ink: number; bx: number; by: number; s: number; t: number } | null>(null)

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
      // the brain sits past the full stop; the line arrives a little above the thread
      const ex = W + F * 0.42
      const ey = baseY - F * 0.12
      const bx = ex - (ENTRY[0] - VBX) * s
      const by = ey - (ENTRY[1] - VBY) * s
      // a slow wave, then a turn that arrives going straight up into the mark
      const d = [
        `M0,${(baseY + F * 0.02).toFixed(1)}`,
        `C${(W * 0.28).toFixed(1)},${(baseY - F * 0.05).toFixed(1)} ${(W * 0.5).toFixed(1)},${(baseY + F * 0.07).toFixed(1)} ${(W * 0.72).toFixed(1)},${baseY.toFixed(1)}`,
        `S${(ex - F * 0.02).toFixed(1)},${(ey + F * 0.3).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`,
      ].join(' ')
      const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      probe.setAttribute('d', d)
      svg.appendChild(probe)
      const len = probe.getTotalLength()
      probe.remove()
      setG({ w: bx + VBW * s + 4, h: by + H + 4, d, ink: 26 * s, bx, by, s, t: len / SPEED })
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
      style={g ? { ['--ht' as string]: `${g.t.toFixed(2)}s` } : undefined}
    >
      {g && (
        <>
          <path d={g.d} pathLength={1} className="hero-thread-line" style={{ strokeWidth: g.ink }} />
          {/* under the words the line is a touch heavier, stepping down to the mark's outline width */}
          {[[0.66, 1.9], [0.76, 1.75], [0.84, 1.6], [0.9, 1.45]].map(([len, w]) => (
            <path key={len} d={g.d} pathLength={1} className="hero-thread-line hero-thread-body" style={{ strokeWidth: Math.max(g.ink, w), strokeDasharray: `${len} 2` }} />
          ))}
          <svg x={g.bx} y={g.by} width={VBW * g.s} height={VBH * g.s} viewBox={LOGO_VIEWBOX} className="hero-thread-mark overflow-visible">
            <path transform={LOGO_TRANSFORM} d={LOGO_PATH} fillRule="evenodd" fill="currentColor" />
          </svg>
        </>
      )}
    </svg>
  )
}
