'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Scroll-driven zoom into the ConFuse mark: the stage pins in the viewport
 * while the page scrolls, everything marked [data-zoom-fade] clears away,
 * and the camera flies into the [data-zoom-target] and settles it on the
 * end frame's [data-zoom-dest], as if going inside ConFuse. There the end frame (`end`) builds
 * around the mark and holds before the page moves on.
 *
 * Progress is tied 1:1 to scroll (no timers, no easing lag), so it scrubs
 * both ways. The scale ramps in on an accelerating curve, the way a camera
 * push reads. Off below 1024px, on short screens and under
 * prefers-reduced-motion: the stage and the end frame then render as plain blocks.
 */
/** Scroll length of the pinned scene, in viewport heights: zoom, then the end frame builds, then it holds. */
const TRAVEL_VH = 230
/** Shares of the travel: the camera push ends at ZOOM_END, the end frame is built by BUILD_END, then holds. */
const ZOOM_END = 0.48
const BUILD_END = 0.8

export function ZoomInto({ children, end }: { children: React.ReactNode; end?: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const over = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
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

    const measure = () => {
      const prev = st.style.transform
      st.style.transform = ''
      stageH = st.offsetHeight
      const vh = window.innerHeight
      top = Math.max(64, (vh - stageH) / 2)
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
      st.style.transform = prev
    }

    const frame = () => {
      raf = 0
      const r = t.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, (top - r.top) / travel))
      // camera push: slow start, then settling on the mark at its end-frame size
      const z = Math.min(1, p / ZOOM_END)
      const e = z * z * (3 - 2 * z)
      const s = 1 + (sEnd - 1) * e
      st.style.transform = p === 0 ? '' : `translate3d(${shift.x * e}px, ${shift.y * e}px, 0) scale(${s})`
      st.style.setProperty('--zf', String(Math.max(0, 1 - z / 0.35)))
      const landed = z >= 1
      // once landed, the end frame's own (crisp) mark takes over from the scaled one
      st.style.opacity = landed ? '0' : '1'
      ov.dataset.landed = String(landed)
      const b = Math.min(1, Math.max(0, (p - ZOOM_END) / (BUILD_END - ZOOM_END)))
      ov.style.setProperty('--zin', String(b))
      ov.style.pointerEvents = b > 0.6 ? 'auto' : 'none'
      st.dataset.zooming = p > 0.05 ? 'true' : 'false'
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const onResize = () => { measure(); frame() }

    measure()
    frame()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    const ro = new ResizeObserver(onResize)
    ro.observe(st)
    ro.observe(ov)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      ro.disconnect()
      cancelAnimationFrame(raf)
      t.style.height = ''
      t.style.marginBottom = ''
      pn.style.top = ''
      st.style.transform = ''
      st.style.opacity = ''
      st.style.removeProperty('--zf')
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
              {end}
            </div>
          )}
        </div>
      </div>
      {!on && end && <div id="whats-confuse" className="scroll-mt-16 pt-12">{end}</div>}
    </>
  )
}
