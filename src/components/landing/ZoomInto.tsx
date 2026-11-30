'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Scroll-driven zoom into the ConFuse mark: the stage pins in the viewport
 * while the page scrolls, everything marked [data-zoom-fade] clears away,
 * and the camera flies into the [data-zoom-target] until it fills the
 * screen and dissolves into the next section, as if going inside ConFuse.
 *
 * Progress is tied 1:1 to scroll (no timers, no easing lag), so it scrubs
 * both ways. The scale ramps in on an accelerating curve, the way a camera
 * push reads. Off below 768px and under prefers-reduced-motion: the stage
 * then renders as a plain block.
 */
const TRAVEL_VH = 110
/** Share of the pinned stage the next content may slide under, so the dissolve hands over with no blank gap. */
const OVERLAP = 0.55

export function ZoomInto({ children }: { children: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)')
    const sync = () => setOn(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const t = track.current
    const pn = pin.current
    const st = stage.current
    if (!on || !t || !pn || !st) return
    const target = st.querySelector<HTMLElement>('[data-zoom-target]')
    if (!target) return

    let origin = { x: 0, y: 0, w: 1 }
    let stageH = 0
    let top = 0
    let raf = 0

    // Untransformed geometry: offsets ignore transforms, so this is stable mid-zoom.
    const measure = () => {
      let x = 0
      let y = 0
      let el: HTMLElement | null = target
      while (el && el !== st) {
        x += el.offsetLeft
        y += el.offsetTop
        el = el.offsetParent as HTMLElement | null
      }
      origin = { x: x + target.offsetWidth / 2, y: y + target.offsetHeight / 2, w: target.offsetWidth }
      stageH = st.offsetHeight
      top = Math.max(64, (window.innerHeight - stageH) / 2)
      pn.style.top = `${top}px`
      t.style.height = `${stageH + (window.innerHeight * TRAVEL_VH) / 100}px`
      t.style.marginBottom = `${-stageH * OVERLAP}px`
      st.style.transformOrigin = `${origin.x}px ${origin.y}px`
    }

    const frame = () => {
      raf = 0
      const r = t.getBoundingClientRect()
      const travel = t.offsetHeight - stageH
      const p = Math.min(1, Math.max(0, (top - r.top) / travel))
      const vw = window.innerWidth
      const vh = window.innerHeight
      // camera push: slow start, then accelerating into the mark
      const e = p * p * (0.4 + 0.6 * p)
      const fill = (Math.hypot(vw, vh) * 1.15) / origin.w
      const s = 1 + (fill - 1) * e
      // bring the mark to the middle of the viewport as we go in
      const sr = pn.getBoundingClientRect()
      const cx = vw / 2 - (sr.left + origin.x)
      const cy = vh / 2 - (sr.top + origin.y)
      const m = Math.min(1, p * 1.6)
      const mm = m * m * (3 - 2 * m)
      st.style.transform = p === 0 ? '' : `translate3d(${cx * mm}px, ${cy * mm}px, 0) scale(${s})`
      st.style.setProperty('--zf', String(Math.max(0, 1 - p / 0.3)))
      st.style.opacity = String(p < 0.78 ? 1 : Math.max(0, 1 - (p - 0.78) / 0.22))
      st.dataset.zooming = p > 0.1 ? "true" : "false"
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const onResize = () => { measure(); frame() }

    measure()
    frame()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    const ro = new ResizeObserver(onResize)
    ro.observe(st)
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
    <div ref={track} className="zoom-track relative">
      <div ref={pin} className={on ? 'sticky' : ''}>
        <div ref={stage} className="zoom-stage relative">
          {children}
        </div>
      </div>
    </div>
  )
}
