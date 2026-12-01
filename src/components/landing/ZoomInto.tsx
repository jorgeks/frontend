'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Scroll-driven zoom into the ConFuse mark: the stage pins in the viewport
 * while the page scrolls, everything marked [data-zoom-fade] clears away,
 * and the camera flies into the [data-zoom-target] and settles it on the
 * end frame's [data-zoom-dest], as if going inside ConFuse. There the end frame (`end`) builds
 * around the mark and holds before the page moves on.
 *
 * Scrolling into the scene starts it and it plays to the built frame on its own (scrolling back
 * up plays it back to the hero), so it never rests halfway. The scale ramps in on an accelerating curve, the way a camera
 * push reads. Off below 1024px, on short screens and under
 * prefers-reduced-motion: the stage and the end frame then render as plain blocks.
 */
/** Scroll length of the pinned scene, in viewport heights: zoom, then the end frame builds, then it holds. */
const TRAVEL_VH = 120
/** Shares of the travel: the camera push ends at ZOOM_END, the end frame is built by BUILD_END, then holds. */
const ZOOM_END = 0.26
const BUILD_END = 0.5

/**
 * Ink threads that reach in from the screen edges and attach to the mark as
 * the camera lands (start point as a share of the end frame, bend sign).
 * Fixed set, drawn 1:1 with the scroll, so it never reads as random noise.
 */
const THREADS: [number, number, number][] = [
  [0, 0.12, 1], [0.2, 0, -1], [0.47, 0, 1], [0.78, 0, -1], [1, 0.18, 1],
  [1, 0.58, -1], [0.88, 1, 1], [0.55, 1, -1], [0.16, 1, 1], [0, 0.66, -1],
]

export function ZoomInto({ children, end }: { children: React.ReactNode; end?: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const over = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const threads = useRef<SVGSVGElement>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)')
    const sync = () => setOn(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const t = track.current
    const pn = pin.current
    const st = stage.current
    const ov = over.current
    if (!on || !t || !pn || !st || !ov) return
    const target = st.querySelector<HTMLElement>('[data-zoom-target] svg') ?? st.querySelector<HTMLElement>('[data-zoom-target]')
    const dest = ov.querySelector<HTMLElement>('[data-zoom-dest]')
    if (!target || !dest) return

    let origin = { x: 0, y: 0 }
    let shift = { x: 0, y: 0 }
    let sEnd = 1
    let stageH = 0
    let top = 0
    let travel = 1
    let raf = 0
    let cur = -1
    // The push and the build never stop halfway: once the scroll moves into the scene it plays to the built
    // frame on its own (or back to the hero when scrolling up), at a fixed pace, whatever the scroll does next.
    let goal = 0, lastRaw = 0, lastT = 0
    const RATE = 0.36 // progress per second: the whole push + build takes about 1.4 s
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // what fades while the camera pushes in: written per element, so the whole stage's styles aren't recalculated each frame
    let fades: HTMLElement[] = []
    let last = { zf: -1, landed: '', zooming: '', zin: -1, pe: '', op: '' }

    const measure = () => {
      const prev = st.style.transform
      st.style.transform = ''
      stageH = st.offsetHeight
      const vh = window.innerHeight
      // centred under the navbar when it fits; when the stage is taller than the screen, pin it with its
      // bottom in view instead, so the whole demo (chat input and Send included) can be seen before the push
      top = stageH <= vh - 64 - 16 ? Math.max(64, (vh - stageH) / 2) : vh - 16 - stageH
      pn.style.top = `${top}px`
      // the end frame fills the viewport under the navbar while the stage is pinned
      ov.style.top = `${64 - top}px`
      ov.style.height = `${vh - 64}px`
      travel = (vh * TRAVEL_VH) / 100
      t.style.height = `${stageH + travel}px`
      t.style.marginBottom = `${Math.max(0, vh - top - stageH)}px`
      const pr = pn.getBoundingClientRect()
      const tr = target.getBoundingClientRect()
      const dr = dest.getBoundingClientRect()
      origin = { x: tr.left + tr.width / 2 - pr.left, y: tr.top + tr.height / 2 - pr.top }
      shift = { x: dr.left + dr.width / 2 - pr.left - origin.x, y: dr.top + dr.height / 2 - pr.top - origin.y }
      sEnd = dr.width / tr.width
      st.style.transformOrigin = `${origin.x}px ${origin.y}px`
      if (anchor.current) anchor.current.style.top = `${travel * (BUILD_END + 0.02) - top + 64}px`
      // threads: from the end frame's edges to the mark's outline, aimed at its centre
      const svg = threads.current
      if (svg) {
        const or = ov.getBoundingClientRect()
        const W = or.width, H = or.height
        const cx = dr.left + dr.width / 2 - or.left, cy = dr.top + dr.height / 2 - or.top
        const rx = dr.width * 0.47, ry = dr.height * 0.44
        const vw = window.innerWidth
        // the end frame sits in the page container; let the threads start at the real screen edge
        const ox = -or.left, ow = vw
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
        svg.innerHTML = THREADS.map(([fx, fy, bend], i) => {
          const sx = ox + fx * ow, sy = fy * H
          const a = Math.atan2(sy - cy, sx - cx)
          const ex = cx + Math.cos(a) * rx, ey = cy + Math.sin(a) * ry
          const dx = ex - sx, dy = ey - sy
          const k = 0.22 * bend
          const c1 = [sx + dx * 0.4 - dy * k, sy + dy * 0.4 + dx * k]
          const c2 = [ex - dx * 0.25, ey - dy * 0.25]
          const d = `M${sx.toFixed(1)},${sy.toFixed(1)} C${c1.map((v) => v.toFixed(1))} ${c2.map((v) => v.toFixed(1))} ${ex.toFixed(1)},${ey.toFixed(1)}`
          return `<path d="${d}" pathLength="1" fill="none" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1" data-i="${i}" />`
        }).join('')
      }
      st.style.transform = prev
    }

    const frame = () => {
      raf = 0
      const r = t.getBoundingClientRect()
      const raw = Math.min(1, Math.max(0, (top - r.top) / travel))
      if (raw > lastRaw && raw > 0.02) goal = BUILD_END
      else if (raw < lastRaw && raw < BUILD_END - 0.02) goal = 0
      else if (raw <= 0) goal = 0
      lastRaw = raw
      // past the built frame nothing moves, so there the scene simply follows the scroll
      const target = raw >= BUILD_END ? raw : goal
      const now = performance.now(), dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0
      lastT = now
      if (cur < 0 || reduced || (cur >= BUILD_END && target >= BUILD_END)) cur = target
      else cur = Math.abs(target - cur) <= RATE * dt ? target : cur + Math.sign(target - cur) * RATE * dt
      if (cur !== target) raf = requestAnimationFrame(frame)
      else lastT = 0
      const p = cur
      // camera push: slow start, then settling on the mark at its end-frame size
      const z = Math.min(1, p / ZOOM_END)
      const e = z * z * (3 - 2 * z)
      const s = 1 + (sEnd - 1) * e
      st.style.transform = p === 0 ? '' : `translate3d(${shift.x * e}px, ${shift.y * e}px, 0) scale(${s})`
      const zf = Math.round(Math.max(0, 1 - z / 0.35) * 1000) / 1000
      if (zf !== last.zf) { last.zf = zf; fades = Array.from(st.querySelectorAll<HTMLElement>('[data-zoom-fade]')); fades.forEach((el) => { el.style.opacity = zf === 1 ? '' : String(zf) }) }
      const landed = String(z >= 1)
      // once landed, the end frame's own (crisp) mark takes over from the scaled one
      if (landed !== last.landed) { last.landed = landed; st.style.opacity = landed === 'true' ? '0' : '1'; ov.dataset.landed = landed }
      const b = Math.min(1, Math.max(0, (p - ZOOM_END) / (BUILD_END - ZOOM_END)))
      if (b !== last.zin) { last.zin = b; ov.style.setProperty('--zin', String(b)) }
      const pe = b > 0.6 ? 'auto' : 'none'
      if (pe !== last.pe) { last.pe = pe; ov.style.pointerEvents = pe }
      // threads draw in with the push (staggered), then hand over to the cards' own lines
      const svg = threads.current
      if (svg && (b < 1 || last.op !== '0')) {
        const op = String(1 - b)
        if (op !== last.op) { last.op = op; svg.style.opacity = op }
        if (b < 1) svg.querySelectorAll('path').forEach((el, i) => {
          const q = Math.min(1, Math.max(0, (p / ZOOM_END - 0.15 - (i % 5) * 0.06) / 0.7))
          const qe = 1 - Math.pow(1 - q, 3)
          el.setAttribute('stroke-dashoffset', (1 - qe).toFixed(4))
        })
      }
      const zooming = String(p > 0.05)
      if (zooming !== last.zooming) { last.zooming = zooming; st.dataset.zooming = zooming }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame) }
    // a click while the scene is half built finishes it: scroll on to where the end frame is complete
    const onClick = () => {
      if (cur <= 0.02 || cur >= BUILD_END - 0.005) return
      const r = t.getBoundingClientRect()
      window.scrollTo({ top: window.scrollY + r.top - (top - BUILD_END * travel) + 2, behavior: reduced ? 'auto' : 'smooth' })
    }
    pn.addEventListener('click', onClick)
    const onResize = () => { measure(); cur = -1; frame() }

    measure()
    frame()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    // the end frame refits itself to short windows after mount (InsideConFuse data-fit), which moves the mark: re-aim
    window.addEventListener('kl-fit', onResize)
    const ro = new ResizeObserver(onResize)
    ro.observe(st)
    ro.observe(ov)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('kl-fit', onResize)
      pn.removeEventListener('click', onClick)
      ro.disconnect()
      cancelAnimationFrame(raf)
      t.style.height = ''
      t.style.marginBottom = ''
      pn.style.top = ''
      st.style.transform = ''
      st.style.opacity = ''
      fades.forEach((el) => { el.style.opacity = '' })
    }
  }, [on])

  return (
    <>
      <div ref={track} className="zoom-track relative">
        {on && <div ref={anchor} id="whats-confuse" className="pointer-events-none absolute left-0 h-px w-px" aria-hidden="true" />}
        <div ref={pin} className={on ? 'sticky' : ''}>
          <div ref={stage} className="zoom-stage relative">
            {children}
          </div>
          {on && end && (
            <div ref={over} className="zoom-end absolute inset-x-0" data-landed="false">
              <svg ref={threads} className="zoom-threads pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true" />
              {end}
            </div>
          )}
        </div>
      </div>
      {!on && end && <div id="whats-confuse" className="scroll-mt-16 pt-12">{end}</div>}
    </>
  )
}
