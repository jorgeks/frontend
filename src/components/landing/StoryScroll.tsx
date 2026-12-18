'use client'

import { useEffect, useRef, useState } from 'react'
import { LOGO_PATH, LOGO_TRANSFORM, LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { useOfferLeft } from './LaunchBadge'
import { SolutionPoints } from './SolutionPoints'
import { OfferCard } from './OfferCard'
import { NowhereHeadline } from './NowhereHeadline'
import { TrustLine } from './TrustLine'

/**
 * One pinned scene after the hero: the problem's context sits in four
 * separate piles (the four source categories); as you scroll they pull apart,
 * then every dot flies into the ConFuse mark and the three steps light up.
 * Deliberately short: the hero, demo and zoom already explain the product, so
 * this leads straight into the launch offer. The scroll drives every position.
 */
const PROBLEMS = ['Context is scattered', 'Duplicated work loops', 'Context-lacking decisions', 'Answers go stale']
// four piles, one per source category: whole icons first, then broken into shards ("nowhere")
const PILES = [[150, 150], [410, 150], [150, 410], [410, 410]]
const W = 560, H = 560
const hash = (x: number) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v) }
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a))

type Dot = { jx: number; jy: number; sx: number; sy: number; tx: number; ty: number; c: number; d: number; extra: boolean; hx: number; hy: number; hOff: boolean; st: boolean }

function buildDots(): Dot[] {
  const [vx, vy, vw, vh] = LOGO_VIEWBOX.split(' ').map(Number)
  const off = document.createElement('canvas')
  off.width = W; off.height = H
  const g = off.getContext('2d')!
  const s = Math.min(W / vw, H / vh) * 0.86
  g.translate((W - vw * s) / 2, (H - vh * s) / 2)
  g.scale(s, s)
  g.translate(-vx, -vy)
  const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(LOGO_TRANSFORM)
  if (m) g.translate(+m[1], +m[2])
  g.fill(new Path2D(LOGO_PATH), 'evenodd')
  const px = g.getImageData(0, 0, W, H).data
  const targets: [number, number][] = []
  for (let y = 0; y < H; y += 7) for (let x = 0; x < W; x += 7) if (px[(y * W + x) * 4 + 3] > 128) targets.push([x, y])
  // each pile starts out drawing its source's icon in dots (repo, docs, chat, logs: same order as PILES)
  const perPile = [0, 1, 2, 3].map((c) => targets.filter((_, i) => i % 4 === c).length)
  const icons = ICONS.map((d, c) => iconPoints(d, perPile[c]))
  const seen = [0, 0, 0, 0]
  const glass = hourglassPoints(targets.length)
  return targets.map(([tx, ty], i) => {
    const c = i % 4, k = seen[c]++, pts = icons[c]
    const extra = k >= pts.length                     // more dots than the icon needs: they appear in flight
    const [ix, iy] = pts[k % pts.length]
    // at the offer the mark becomes an hourglass: the brain's dots in raster order fill its points in raster order
    const [hx, hy] = glass[Math.min(i, glass.length - 1)]
    // where this dot ends up when its icon breaks: the icon cracks into five shards that drift apart and
    // tilt, and a few loose dots fall off below. Fixed (hashed), so it breaks the same way every time.
    const off = hash(c * 9.1 + 1.3) * Math.PI * 2
    const sector = Math.floor((((Math.atan2(iy, ix) + off) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2 / 5))
    const mid = (sector + 0.5) * (Math.PI * 2 / 5) - off
    const push = 12 + hash(c * 4 + sector) * 14, tilt = (hash(c * 7 + sector * 3) - 0.5) * 0.3
    let jx = Math.cos(mid) * push + (ix * Math.cos(tilt) - iy * Math.sin(tilt) - ix)
    let jy = Math.sin(mid) * push + (ix * Math.sin(tilt) + iy * Math.cos(tilt) - iy) + 6
    if (hash(i * 2.7 + 0.5) < 0.12) { jx += (hash(i * 3.3) - 0.5) * 50; jy += 30 + hash(i * 1.9) * 50 } // loose grains
    return { jx, jy, sx: PILES[c][0] + ix, sy: PILES[c][1] + iy, tx, ty, c, d: ((tx + ty) / (W + H)) * 0.35, extra, hx, hy, hOff: i >= glass.length, st: Math.abs(hx - W / 2) < 8 && hy > SAND_TOP && hy < SAND_END }
  })
}

// the falling stream between the bulbs: its dots loop downwards while the offer is on screen
const SAND_TOP = H / 2 + 4, SAND_END = 372, SAND_SPEED = 30 // px per second

/** Hourglass for the launch offer (limited time): two bars, the glass walls and its sand, as a halftone. */
function hourglassPoints(max: number): [number, number][] {
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  const L = 170, R = 390, T = 70, B = 490, mid = H / 2
  const glass = new Path2D()
  glass.moveTo(L + 12, T + 18)
  glass.bezierCurveTo(L + 12, T + 130, mid - 30, mid - 40, mid - 12, mid)
  glass.bezierCurveTo(mid - 30, mid + 40, L + 12, B - 130, L + 12, B - 18)
  glass.lineTo(R - 12, B - 18)
  glass.bezierCurveTo(R - 12, B - 130, mid + 30, mid + 40, mid + 12, mid)
  glass.bezierCurveTo(mid + 30, mid - 40, R - 12, T + 130, R - 12, T + 18)
  glass.closePath()
  g.fillStyle = '#000'
  g.fillRect(L - 22, T, R - L + 44, 16)                        // top and bottom bars
  g.fillRect(L - 22, B - 16, R - L + 44, 16)
  g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(glass)   // the glass
  g.save(); g.clip(glass)
  g.fillRect(0, T + 120, W, mid - T - 120)                    // sand left in the top bulb
  g.beginPath(); g.moveTo(L, B); g.lineTo(L, B - 60); g.quadraticCurveTo(mid, B - 170, R, B - 60); g.lineTo(R, B); g.fill() // the pile below
  g.fillRect(mid - 4, mid, 8, B - mid)                         // the falling stream
  g.restore()
  const px = g.getImageData(0, 0, W, H).data
  const at = (step: number) => {
    const out: [number, number][] = []
    for (let y = T; y < H; y += step) for (let x = 0; x < W; x += step) if (px[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 128) out.push([x, y])
    return out
  }
  let step = 7, pts = at(step)
  while (pts.length > max) { step += 0.25; pts = at(step) }   // never more points than the mark has dots
  return pts
}

// lucide icons (24-unit paths) of the four source categories, circles written as arcs
const ICONS = [
  'M15 6a9 9 0 0 0-9 9V3 M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z M14 2v5a1 1 0 0 0 1 1h5 M10 9H8 M16 13H8 M16 17H8',
  'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z',
  'M12 19h8 m-16-2 6-6-6-6',
]
const ICON_PX = 200

/** Dots on a halftone grid inside the icon's stroke, centred on 0,0; as many as fit up to `max`. */
function iconPoints(d: string, max: number): [number, number][] {
  const c = document.createElement('canvas')
  c.width = c.height = ICON_PX + 40
  const g = c.getContext('2d')!
  g.translate(20, 20); g.scale(ICON_PX / 24, ICON_PX / 24)
  g.lineWidth = 2.8; g.lineCap = 'round'; g.lineJoin = 'round'
  g.stroke(new Path2D(d))
  const px = g.getImageData(0, 0, c.width, c.height).data
  const at = (step: number) => {
    const out: [number, number][] = []
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step)
      if (px[(Math.round(y) * c.width + Math.round(x)) * 4 + 3] > 128) out.push([x - c.width / 2, y - c.height / 2])
    return out
  }
  // one grid for all four icons so they read as the same halftone; spare dots join in flight
  let step = 6.5
  let pts = at(step)
  while (pts.length > max) { step += 0.25; pts = at(step) }
  return pts
}

// stable stages of the scene (values of p) and the scroll bands that select them
const STAGE = { icons: 0, list: 0.3, brain: 0.7, hourglass: 0.95 }
const RATE = 0.34 // p per second while a transition plays: about 0.9 to 1.2 s each
function stageOf(raw: number, offer: boolean) {
  if (raw < 0.12) return STAGE.icons      // icons + trust stat, "everywhere"
  if (raw < 0.36) return STAGE.list       // piles apart + numbered list, "nowhere"
  if (offer && raw >= 0.84) return STAGE.hourglass
  return STAGE.brain                      // the mark + the solution
}

export function StoryScroll() {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const dots = useRef<Dot[]>([])
  // `raw` follows the scrollbar; `p` is what's drawn. The scene snaps to stable stages, and p plays each transition to its
  // end on its own, so stopping the scroll never leaves dots or text halfway between two states.
  const [raw, setRaw] = useState(0)
  const [p, setP] = useState(0)
  const pRef = useRef(0)

  useEffect(() => {
    dots.current = buildDots()
    const onScroll = () => {
      if (!wrap.current) return
      const r = wrap.current.getBoundingClientRect()
      setRaw(clamp(-r.top / (r.height - window.innerHeight)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const left = useOfferLeft()
  const offerOn = left === null || left > 0

  useEffect(() => {
    const target = stageOf(raw, offerOn)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) { pRef.current = target; setP(target); return }
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const cur = pRef.current, dir = Math.sign(target - cur)
      const next = Math.abs(target - cur) <= RATE * dt ? target : cur + dir * RATE * dt
      pRef.current = next; setP(next)
      if (next !== target) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [raw, offerOn])

  const hg = offerOn ? ease(span(p, 0.8, 0.9)) : 0   // at the offer the mark turns into an hourglass

  useEffect(() => {
    const c = cv.current; if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = W * dpr; c.height = H * dpr
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim()
    const brk = ease(span(p, 0.03, 0.28))              // "nowhere": each icon breaks into loose, scattered dots
    const gather = span(p, 0.3, 0.6)                // then fly into the mark
    const len = SAND_END - SAND_TOP
    // each source icon in the brand plum, one intensity per source (repo, docs, chat, logs); it fades to ink in the mark
    const dark = document.documentElement.classList.contains('dark')
    const PLUM = dark ? ['322 70% 84%', '322 55% 74%', '322 45% 64%', '322 38% 56%'] : ['322 55% 26%', '322 45% 36%', '322 38% 46%', '322 32% 56%']
    const draw = (secs: number) => {
      g.clearRect(0, 0, W, H)
      for (const d of dots.current) {
        const t = ease(clamp((gather - d.d) / 0.65))
        const ox = d.sx - W / 2 + d.jx * brk, oy = d.sy - H / 2 + d.jy * brk
        const x0 = W / 2 + ox + (d.tx - W / 2 - ox) * t
        const y0 = H / 2 + oy + (d.ty - H / 2 - oy) * t
        let hy = d.hy, edge = 1
        if (d.st && secs > 0) {
          const k = (d.hy - SAND_TOP + secs * SAND_SPEED) % len
          const u = k / len
          hy = SAND_TOP + len * u * u                      // grains accelerate as they fall, so they spread out
          edge = Math.min(1, u * 8, (1 - u) * 8)            // appear at the neck, sink into the pile
        }
        const x = x0 + (d.hx - x0) * hg, y = y0 + (hy - y0) * hg
        const a = (d.extra ? 0.9 * t : 0.35 + 0.55 * t) * (d.hOff ? 1 - hg : 1) * edge
        if (a <= 0.01) continue
        const r = 1.6 + t * 0.9
        if (t < 1 && hg === 0) {
          g.fillStyle = `hsl(${PLUM[d.c]} / ${Math.min(1, a * 1.8) * (1 - t)})`
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
          if (t > 0) { g.fillStyle = `hsl(${ink} / ${a * t})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
          continue
        }
        g.fillStyle = `hsl(${ink} / ${a})`
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
      }
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (hg < 0.999 || still) { draw(0); return }
    let raf = 0
    const tick = (now: number) => { draw(now / 1000); raf = requestAnimationFrame(tick) }  // page clock: scrolling doesn't restart the sand
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [p, hg])

  // preview: ?trust=1..4, design options for the 84% / 33% trust gap
  const phase = p < 0.36 ? 'problem' : offerOn && p >= 0.84 ? 'offer' : 'solution'
  const statOn = p < 0.12                       // first the trust stat, then the numbered list in its place
  const probOn = p >= 0.2 ? 4 : 0   // the list lights up row by row (CSS delays) once it's shown
  const step = p < 0.62 ? -1 : p < 0.68 ? 0 : p < 0.74 ? 1 : 2
  // each label stays centred on its pile and just outside it, following the pile as it moves and grows
  return (
    <section ref={wrap} id="features" className="relative border-t border-border" style={{ height: '340vh' }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden max-lg:h-[100svh] max-lg:pt-14">
        <div className="story-dune pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-lg grid items-center gap-4 lg:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="fit-k relative min-h-[330px] lg:min-h-[420px]">
            <div className="story-swap" data-on={phase === 'problem'}>
              <p className="eyebrow mb-5 text-subtle">The problem</p>
              <h2 className="text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.75rem]"><NowhereHeadline swapped={!statOn} /></h2>
              <div className="mt-7 grid">
              <div className="story-swap [grid-area:1/1]" data-on={statOn}><TrustLine /></div>
              <ul className="story-swap space-y-3 [grid-area:1/1]" data-on={!statOn}>
                {PROBLEMS.map((t, i) => (
                  <li key={t} className="story-row flex items-baseline gap-4 text-lg" data-on={i < probOn} style={{ transitionDelay: i < probOn ? `${200 + i * 160}ms` : '0ms' }}>
                    <span className="font-mono text-sm text-foreground">0{i + 1}</span>{t}
                  </li>
                ))}
              </ul>
              </div>
            </div>
            <div className="story-swap absolute inset-0" data-on={phase === 'solution'}>
              <p className="eyebrow mb-5 text-subtle">The solution</p>
              <h2 className="text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.75rem]">One place that actually<br />knows your stack.</h2>
              <SolutionPoints step={step} />
            </div>
            {/* the scene ends on the launch offer, next to the mark */}
            <div className="story-swap absolute inset-0" data-on={phase === 'offer'}>
              <OfferCard left={left} />
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[min(72vw,calc(100svh-450px))] lg:max-w-[min(calc(560px*var(--fit)),calc(100svh-150px))]">
            <canvas ref={cv} className="absolute inset-0 h-full w-full" aria-hidden="true" />

          </div>
        </div>
      </div>
    </section>
  )
}
