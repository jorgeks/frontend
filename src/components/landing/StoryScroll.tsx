'use client'

import { useEffect, useRef, useState } from 'react'
import { LOGO_PATH, LOGO_TRANSFORM, LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { SOURCE_CATEGORIES } from './integrations'
import { useOfferLeft } from './LaunchBadge'
import { CHAPTERS } from './LiveDemo'
import { OfferCard } from './OfferCard'
import { TrustViz } from './TrustViz'

/**
 * One pinned scene after the hero: the problem's knowledge sits in four
 * separate piles (the four source categories); as you scroll they pull apart,
 * then every dot flies into the ConFuse mark and the three steps light up.
 * Deliberately short: the hero, demo and zoom already explain the product, so
 * this leads straight into the launch offer. The scroll drives every position.
 */
const PROBLEMS = ['Knowledge is scattered', 'AI that guesses', 'Onboarding takes weeks', 'Answers go stale']
// macOS system colours, one per source pile (repos, docs, conversations, logs)
const PILE_COLOURS = ['#0A84FF', '#FF9F0A', '#30D158', '#BF5AF2']
const W = 560, H = 560
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a))

type Dot = { sx: number; sy: number; tx: number; ty: number; c: number; d: number }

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
  // four piles, one per source category, in the corners
  const piles = [[120, 120], [440, 120], [120, 440], [440, 440]]
  return targets.map(([tx, ty], i) => {
    const c = i % 4
    // golden-angle spiral inside the pile: no randomness
    const k = Math.floor(i / 4), a = k * 2.39996, r = 6 * Math.sqrt(k)
    return { sx: piles[c][0] + Math.cos(a) * r, sy: piles[c][1] + Math.sin(a) * r, tx, ty, c, d: ((tx + ty) / (W + H)) * 0.35 }
  })
}

export function StoryScroll() {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const dots = useRef<Dot[]>([])
  const [p, setP] = useState(0)
  const toneRef = useRef<string | null>(null)

  useEffect(() => {
    dots.current = buildDots()
    const onScroll = () => {
      if (!wrap.current) return
      const r = wrap.current.getBoundingClientRect()
      setP(clamp(-r.top / (r.height - window.innerHeight)))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const c = cv.current; if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = W * dpr; c.height = H * dpr
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim()
    const colours = toneRef.current === '1' || toneRef.current === '3'
    const spread = ease(span(p, 0.03, 0.28))           // the piles pull apart
    const gather = span(p, 0.3, 0.6)                // then fly into the mark
    const fade = 1
    for (const d of dots.current) {
      const t = ease(clamp((gather - d.d) / 0.65))
      const ox = (d.sx - W / 2) * (1 + spread * 0.18), oy = (d.sy - H / 2) * (1 + spread * 0.18)
      const x = W / 2 + ox + (d.tx - W / 2 - ox) * t
      const y = H / 2 + oy + (d.ty - H / 2 - oy) * t
      g.fillStyle = colours && t < 0.98
        ? `color-mix(in oklab, ${PILE_COLOURS[d.c]} ${Math.round((1 - t) * 100)}%, hsl(${ink}))`
        : `hsl(${ink} / ${(0.35 + 0.55 * t) * fade})`
      if (colours) g.globalAlpha = (0.55 + 0.4 * t) * fade
      g.beginPath(); g.arc(x, y, 1.6 + t * 0.9, 0, Math.PI * 2); g.fill()
    }
  }, [p])

  const left = useOfferLeft()
  // preview: ?trust=1..4, design options for the 84% / 33% trust gap
  const [tv, setTv] = useState<string | null>(null)
  // preview: ?tone=1 coloured piles, 2 coloured text, 3 coloured piles + dune wash
  const [tone, setTone] = useState<string | null>(null)
  toneRef.current = tone
  useEffect(() => { const q = new URLSearchParams(window.location.search); setTv(q.get('trust')); setTone(q.get('tone')) }, [])
  const offerOn = left === null || left > 0
  const phase = p < 0.36 ? 'problem' : offerOn && p >= 0.84 ? 'offer' : 'solution'
  const probOn = Math.floor(span(p, 0.03, 0.28) * 4.999)
  const step = p < 0.62 ? -1 : p < 0.68 ? 0 : p < 0.74 ? 1 : 2
  const gathered = span(p, 0.3, 0.6)

  return (
    <section ref={wrap} id="features" className="relative border-t border-border" style={{ height: '340vh' }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        {tone === '3' && <div className="story-dune pointer-events-none absolute inset-0" aria-hidden="true" />}
        <div className="container-lg grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="relative min-h-[420px]">
            <div className="story-swap" data-on={phase === 'problem'}>
              <p className="eyebrow mb-5 text-subtle">The problem</p>
              <h2 className="text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.75rem]">Your knowledge is everywhere.<br />And that means it&apos;s nowhere.</h2>
              {tv && <div className="mt-7"><TrustViz v={tv} tone={tone} /></div>}
              <ul className={tv ? 'mt-7 space-y-3' : 'mt-8 space-y-3'}>
                {PROBLEMS.map((t, i) => (
                  <li key={t} className="story-row flex items-baseline gap-4 text-lg" data-on={i < probOn}>
                    <span className={`font-mono text-sm ${tone ? 'text-[hsl(var(--brand-soft))]' : 'text-subtle'}`}>0{i + 1}</span>{t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="story-swap absolute inset-0" data-on={phase === 'solution'}>
              <p className="eyebrow mb-5 text-subtle">The solution</p>
              <h2 className="text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.75rem]">One place that actually<br />knows your stack.</h2>
              <ol className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-2xl">
                {CHAPTERS.map((c, i) => (
                  <li key={c.title} className="story-row flex items-baseline gap-2" data-on={i <= step}>
                    <span className="font-mono text-sm text-subtle">0{i + 1}</span>{c.title}
                  </li>
                ))}
              </ol>
            </div>
            {/* the scene ends on the launch offer, next to the mark */}
            <div className="story-swap absolute inset-0" data-on={phase === 'offer'}>
              <OfferCard left={left} />
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            <canvas ref={cv} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            {/* each pile is a source category (the logos themselves are in the Dock above) */}
            {SOURCE_CATEGORIES.map((c, i) => (
              <span key={c.id} className="absolute flex flex-col items-center gap-1.5 text-xs text-muted-foreground transition-opacity duration-300"
                style={{ left: `${[21, 79, 21, 79][i]}%`, top: `${[5, 5, 95, 95][i]}%`, transform: 'translate(-50%,-50%)', opacity: 1 - gathered * 1.6 }}>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5"><c.icon className="h-3 w-3" aria-hidden="true" style={tone === '1' || tone === '3' ? { color: PILE_COLOURS[i] } : undefined} />{c.name}</span>
              </span>
            ))}

          </div>
        </div>
      </div>
    </section>
  )
}
