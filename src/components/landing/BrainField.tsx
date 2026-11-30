'use client'

import { useEffect, useRef } from 'react'
import { LOGO_PATH } from '@/components/brand/logo-path'
import { ANSWER } from './agent-context'

/**
 * The inside of the ConFuse mark, after the pitch deck's brain (v7/v8,
 * slides 7–8): a field of chunk nodes sitting on the mark's own strokes,
 * linked to their near neighbours, breathing, with sparks that hop along
 * the edges. A hovered Intelligence Layer card lights the field from the
 * card's own ink point and plays what that card describes:
 *   knowledge-graph   entity names on the graph, relations hopping between them
 *   embeddings        chunks regroup by meaning, groups pulse together
 *   hybrid-retrieval  a query lands, a similarity ring spreads, then a walk along the edges; the fused result goes back
 *   cross-source-links chunks take their source's colour and links arc between different sources
 *   context-capsules  the relevant chunks gather and get wrapped into one pack that is sent out
 *   temporal-links    time sweeps across; changed chunks light up and link back, outdated ones go grey and dashed
 * Drawn on a canvas in the logo's own coordinates; the positions come from a
 * fixed seed so every visit sees the same brain. Idle (no hover): nothing runs.
 */

const VB = { x: 150, y: 262, w: 1020, h: 868 }
const TX = 100, TY = 124 // LOGO_TRANSFORM

type N = { x: number; y: number; r: number; ph: number; src: number; old: boolean; grp: number; gx: number; gy: number; hot: number }
type Spark = { a: N | P; b: N | P; t: number; dur: number; bow: number; big?: boolean; done?: () => void }
type P = { x: number; y: number }
type Arc = { a: N; b: N; born: number; life: number; bow: number; dashed?: boolean }

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)

/** Built once: nodes on the strokes, edges to near neighbours. */
let FIELD: { nodes: N[]; edges: [number, number][]; adj: number[][] } | null = null
function field() {
  if (FIELD) return FIELD
  const r = rng(20261122)
  const c = document.createElement('canvas').getContext('2d')!
  const path = new Path2D()
  path.addPath(new Path2D(LOGO_PATH), new DOMMatrix().translateSelf(TX, TY))
  const nodes: N[] = []
  const CL: P[] = [{ x: 420, y: 560 }, { x: 760, y: 500 }, { x: 1010, y: 650 }, { x: 560, y: 820 }, { x: 870, y: 860 }]
  for (let tries = 0; nodes.length < 170 && tries < 80000; tries++) {
    const x = VB.x + r() * VB.w, y = VB.y + r() * VB.h
    if (!c.isPointInPath(path, x, y, 'evenodd')) continue
    if (nodes.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < 30 * 30)) continue
    const grp = Math.floor(r() * CL.length)
    const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 92
    nodes.push({
      x, y, r: 0.85 + r() * 0.6, ph: r() * 6.28, src: Math.floor(r() * 4), old: r() < 0.14,
      grp, gx: CL[grp].x + Math.cos(ang) * rad, gy: CL[grp].y + Math.sin(ang) * rad * 0.8, hot: 0,
    })
  }
  const edges: [number, number][] = []
  const adj: number[][] = nodes.map(() => [])
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => ({ j, d: dist(a, b) })).filter((o) => o.j !== i && o.d < 62).sort((p, q) => p.d - q.d).slice(0, 3)
    near.forEach(({ j }) => {
      if (adj[i].includes(j)) return
      edges.push([i, j]); adj[i].push(j); adj[j].push(i)
    })
  })
  FIELD = { nodes, edges, adj }
  return FIELD
}

/** Nodes nearest to a few spots, for names and picks (stable across visits). */
const nearest = (nodes: N[], p: P, not: N[] = []) =>
  nodes.filter((n) => !n.old && !not.includes(n)).sort((a, b) => dist(a, p) - dist(b, p))[0]

/** Deck palette per source in the cross-source view: repositories, documentation, conversations, logs. */
const SRC_COL = ['#4F8DFF', '#10B981', 'brand', 'ink']

export function BrainField({ mode, anchor }: { mode: string | null; anchor: P | null }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const live = useRef({ mode: null as string | null, anchor: null as P | null, t0: 0, out: 0 })

  useEffect(() => {
    const s = live.current
    if (mode) { s.mode = mode; s.anchor = anchor; s.t0 = performance.now(); s.out = 0 }
    else if (s.mode) s.out = performance.now()
  }, [mode, anchor?.x, anchor?.y]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = cv.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { nodes, edges, adj } = field()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, last = performance.now(), k = 1, dpr = 1
    const css = getComputedStyle(document.documentElement)
    const v = (name: string) => css.getPropertyValue(name).trim()
    let FG = v('--foreground'), BR = v('--brand'), BG = v('--card')
    const ink = (a: number) => `hsl(${FG} / ${a})`
    const brand = (a: number) => `hsl(${BR} / ${a})`
    const srcCol = (i: number, a: number) => (SRC_COL[i] === 'brand' ? brand(a) : SRC_COL[i] === 'ink' ? ink(a) : SRC_COL[i] + Math.round(a * 255).toString(16).padStart(2, '0'))

    const size = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr)
      k = r.width / VB.w
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(canvas)

    // per-run state
    let run = { mode: '' as string, t0: 0 }
    let sparks: Spark[] = [], arcs: Arc[] = [], trail = new Map<string, number>()
    let acc = 0, cycle = -1
    const names = ANSWER.map((a, i) => ({ text: a.cite, n: null as N | null, at: [{ x: 520, y: 520 }, { x: 760, y: 660 }, { x: 330, y: 790 }, { x: 640, y: 900 }][i] }))
    names.forEach((nm) => { nm.n = nearest(nodes, nm.at, names.map((o) => o.n!).filter(Boolean)) })
    const capCentre = { x: 720, y: 680 }
    const capSet = nodes.filter((n) => !n.old && dist(n, capCentre) < 150)

    const glow = (x: number, y: number, rad: number, col: (a: number) => string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, col(a)); g.addColorStop(1, col(0))
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832); ctx.fill()
    }
    const hop = (from: N, depth: number, t: number, max = 4) => {
      const opts = adj[nodes.indexOf(from)].map((j) => nodes[j]).filter((n) => !n.old)
      if (!opts.length || depth > max) return
      const to = opts[Math.floor(((t * 7.13 + depth * 3.7) % 1) * opts.length)] ?? opts[0]
      from.hot = 1
      sparks.push({ a: from, b: to, t: 0, dur: 460, bow: 0, done: () => {
        to.hot = 1
        trail.set(`${nodes.indexOf(from)}-${nodes.indexOf(to)}`, 1)
        if (depth < max && ((t * 13.7 + depth) % 1) < 0.8) hop(to, depth + 1, t + 0.37)
      } })
    }
    const pos = (n: N, e: number) => ({ x: n.x + (n.gx - n.x) * e, y: n.y + (n.gy - n.y) * e })

    const pill = (x: number, y: number, text: string, a: number) => {
      const px = 1 / k
      ctx.font = `500 ${11 * px}px ui-monospace, SFMono-Regular, Menlo, monospace`
      const w = ctx.measureText(text).width + 14 * px, h = 20 * px
      ctx.globalAlpha = a
      ctx.fillStyle = `hsl(${BG} / .94)`; ctx.strokeStyle = ink(0.16); ctx.lineWidth = px
      ctx.beginPath(); ctx.roundRect(x, y - h / 2, w, h, 6 * px); ctx.fill(); ctx.stroke()
      ctx.fillStyle = ink(0.85); ctx.textBaseline = 'middle'; ctx.fillText(text, x + 7 * px, y + 0.5 * px)
      ctx.globalAlpha = 1
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(48, now - last); last = now
      const s = live.current
      if (!s.mode) { ctx.clearRect(0, 0, canvas.width, canvas.height); return }
      if (run.mode !== s.mode || run.t0 !== s.t0) {
        run = { mode: s.mode, t0: s.t0 }
        sparks = []; arcs = []; trail = new Map(); acc = 0; cycle = -1
        nodes.forEach((n) => (n.hot = 0))
        FG = v('--foreground'); BR = v('--brand'); BG = v('--card')
      }
      const t = reduce ? 4000 : now - s.t0
      const fadeOut = s.out ? clamp(1 - (now - s.out) / 280) : 1
      if (s.out && fadeOut <= 0) { s.mode = null; s.out = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); return }
      const A = s.anchor ?? { x: 160, y: 654 }
      const m = s.mode
      const px = 1 / k

      ctx.setTransform(dpr * k, 0, 0, dpr * k, -VB.x * dpr * k, -VB.y * dpr * k)
      ctx.clearRect(VB.x, VB.y, VB.w, VB.h)
      ctx.globalAlpha = fadeOut

      // light spreads in from the card's ink point (deck: from the centre outwards)
      const lit = (n: P) => clamp((t - dist(n, A) * 0.6 - 60) / 260)
      const decay = Math.exp(-dt / 420)
      nodes.forEach((n) => { n.hot *= decay })
      trail.forEach((a, key) => { const na = a * Math.exp(-dt / 900); if (na < 0.02) trail.delete(key); else trail.set(key, na) })

      const emb = m === 'embeddings' ? ease(clamp((t - 300) / 1100)) : 0
      const split = m === 'cross-source-links' ? clamp((t - 300) / 600) : 0
      const aged = m === 'temporal-links' ? clamp((t - 300) / 600) : 0
      const sweep = m === 'temporal-links' ? VB.x + ((t - 500) % 3400) / 3400 * (VB.w + 120) - 60 : -1e4

      /* ── behaviour per card ── */
      if (!reduce) acc += dt
      if (m === 'knowledge-graph' && t > 900 && acc > 320) {
        acc = 0
        const pick = ((t / 480) | 0) % 3 === 0 ? names[((t / 1440) | 0) % 4].n! : nodes[Math.floor(((t * 0.618) % 1) * nodes.length)]
        if (!pick.old) hop(pick, 0, (t * 0.001) % 1)
      }
      if (m === 'embeddings' && t > 1500 && acc > 650) {
        acc = 0
        const g = ((t / 650) | 0) % 5
        nodes.forEach((n) => { if (n.grp === g) n.hot = Math.max(n.hot, 0.75) })
      }
      if (m === 'hybrid-retrieval' && t > 350) {
        const T = 3800, c = Math.floor((t - 350) / T), u = (t - 350) % T
        const Q = [names[0].n!, names[1].n!, names[3].n!][c % 3]
        if (c !== cycle) {
          cycle = c
          sparks.push({ a: A, b: Q, t: 0, dur: 620, bow: 40, big: true, done: () => { Q.hot = 1 } })
        }
        const ring = clamp((u - 640) / 700)
        if (ring > 0 && ring < 1) {
          const R = 40 + 150 * ease(ring)
          ctx.strokeStyle = brand(0.55 * (1 - ring)); ctx.lineWidth = 1.5 * px
          ctx.beginPath(); ctx.arc(Q.x, Q.y, R, 0, 6.2832); ctx.stroke()
          glow(Q.x, Q.y, R, brand, 0.07 * (1 - ring))
          nodes.forEach((n) => { if (!n.old && Math.abs(dist(n, Q) - R) < 14) n.hot = Math.max(n.hot, 0.85) })
        }
        if (u > 1250 && u - dt <= 1250) { hop(Q, 0, 0.21, 5); hop(Q, 0, 0.67, 5) }
        if (u > 3000 && u - dt <= 3000) sparks.push({ a: Q, b: A, t: 0, dur: 640, bow: -40, big: true })
      }
      if (m === 'cross-source-links' && t > 900 && acc > 420) {
        acc = 0
        const a = nodes[Math.floor(((t * 0.381) % 1) * nodes.length)]
        const cands = nodes.filter((b) => b.src !== a.src && !b.old && dist(a, b) > 170 && dist(a, b) < 420)
        const b = cands[Math.floor(((t * 0.719) % 1) * cands.length)]
        if (b && !a.old) {
          arcs.push({ a, b, born: t, life: 3400, bow: (((t / 420) | 0) % 2 ? 1 : -1) * 0.22 })
          if (arcs.length > 9) arcs.shift()
        }
      }
      let pack = 0
      if (m === 'context-capsules') {
        capSet.forEach((n, i) => { if (t > 500 + i * 45) n.hot = Math.max(n.hot, 0.9) })
        pack = ease(clamp((t - 1200) / 700))
        if (t > 2100 && acc > 1100) {
          acc = 0
          sparks.push({ a: capCentre, b: A, t: 0, dur: 820, bow: 30, big: true })
        }
      }
      if (m === 'temporal-links') {
        nodes.forEach((n) => {
          if (!n.old && Math.abs(n.x - sweep) < 10) {
            n.hot = Math.max(n.hot, 0.6)
            if (((n.x * 7 + n.y) | 0) % 15 === 0) {
              const prev = nodes.filter((b) => !b.old && b.x < n.x - 90 && b.x > n.x - 260 && Math.abs(b.y - n.y) < 160)
              const b = prev[((n.y | 0) % Math.max(1, prev.length))]
              if (b && !arcs.some((ar) => ar.a === n)) arcs.push({ a: n, b, born: t, life: 2600, bow: -0.3, dashed: false })
            }
          }
        })
        arcs = arcs.filter((ar) => t - ar.born < ar.life)
      }

      /* ── draw ── */
      // edges: the strokes' own structure
      ctx.lineCap = 'round'
      for (const [i, j] of edges) {
        const a = nodes[i], b = nodes[j]
        const l = Math.min(lit(a), lit(b)) * (1 - emb)
        if (l <= 0.02) continue
        const pa = emb ? pos(a, emb) : a, pb = emb ? pos(b, emb) : b
        const old = aged > 0.5 && (a.old || b.old)
        const tr = Math.max(trail.get(`${i}-${j}`) ?? 0, trail.get(`${j}-${i}`) ?? 0)
        const h = Math.max(a.hot, b.hot)
        ctx.lineWidth = (tr > 0.05 ? 1.8 : 1) * px
        ctx.strokeStyle = tr > 0.05 ? brand(0.25 + 0.6 * tr)
          : split > 0 && a.src !== b.src ? ink(0.1 * l)
          : split > 0 ? srcCol(a.src, (0.22 + 0.3 * h) * l * split)
          : old ? ink(0.18 * l) : ink((0.16 + 0.3 * h) * l)
        if (old) ctx.setLineDash([3 * px, 4 * px])
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke()
        if (old) ctx.setLineDash([])
      }
      // embedding groups: a faint shared halo once they have regrouped
      if (emb > 0.6) {
        ;[{ x: 420, y: 560 }, { x: 760, y: 500 }, { x: 1010, y: 650 }, { x: 560, y: 820 }, { x: 870, y: 860 }].forEach((c, g) => {
          const h = nodes.filter((n) => n.grp === g).reduce((m2, n) => Math.max(m2, n.hot), 0)
          ctx.strokeStyle = ink(0.07 + 0.2 * h * (emb - 0.6) / 0.4); ctx.lineWidth = px
          ctx.setLineDash([2 * px, 5 * px]); ctx.beginPath(); ctx.arc(c.x, c.y, 112, 0, 6.2832); ctx.stroke(); ctx.setLineDash([])
        })
      }
      // links that arc across (cross-source, temporal)
      for (const ar of arcs) {
        const age = (t - ar.born) / ar.life
        const draw = clamp((t - ar.born) / 520)
        const a = Math.min(1, (1 - age) * 3) * draw
        const mx = (ar.a.x + ar.b.x) / 2, my = (ar.a.y + ar.b.y) / 2
        const dx = ar.b.x - ar.a.x, dy = ar.b.y - ar.a.y
        const cx = mx - dy * ar.bow, cy = my + dx * ar.bow
        ctx.strokeStyle = brand(0.75 * a); ctx.lineWidth = 1.6 * px
        ctx.setLineDash([1000, 1000]); ctx.lineDashOffset = 1000 - 1000 * draw * 1
        ctx.beginPath(); ctx.moveTo(ar.a.x, ar.a.y)
        // partial quadratic: sample it so the draw-in follows the curve
        const steps = 24
        for (let s2 = 1; s2 <= steps * draw; s2++) {
          const u = s2 / steps, w = 1 - u
          ctx.lineTo(w * w * ar.a.x + 2 * w * u * cx + u * u * ar.b.x, w * w * ar.a.y + 2 * w * u * cy + u * u * ar.b.y)
        }
        ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0
        if (draw >= 1 && age < 0.15) { ar.b.hot = Math.max(ar.b.hot, 0.9); ar.a.hot = Math.max(ar.a.hot, 0.6) }
      }
      // nodes
      for (const n of nodes) {
        const l = lit(n)
        if (l <= 0.02) continue
        const p = emb ? pos(n, emb) : n
        const breath = 0.85 + 0.15 * Math.sin(now * 0.0014 + n.ph)
        const out = m === 'context-capsules' && pack > 0 && !capSet.includes(n) ? 1 - 0.65 * pack : 1
        const old = aged > 0 && n.old
        const rad = (2.1 * n.r * breath * (1 + 0.7 * n.hot)) * px
        if (n.hot > 0.05) glow(p.x, p.y, 13 * px * (1 + n.hot), brand, 0.24 * n.hot * l * out)
        if (old) {
          ctx.strokeStyle = ink(0.35 * l); ctx.lineWidth = 1.1 * px
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.2832); ctx.stroke()
          continue
        }
        ctx.fillStyle = n.hot > 0.05 ? brand(Math.min(1, 0.55 + n.hot) * l * out)
          : split > 0 ? srcCol(n.src, 0.85 * l * split)
          : ink((0.55 + 0.35 * l) * l * out)
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.2832); ctx.fill()
      }
      // the pack
      if (pack > 0) {
        const xs = capSet.map((n) => n.x), ys = capSet.map((n) => n.y)
        const x0 = Math.min(...xs) - 26, x1 = Math.max(...xs) + 26, y0 = Math.min(...ys) - 26, y1 = Math.max(...ys) + 26
        const per = 2 * (x1 - x0 + y1 - y0)
        ctx.fillStyle = brand(0.05 * pack)
        ctx.strokeStyle = brand(0.85); ctx.lineWidth = 1.5 * px
        ctx.setLineDash([per * pack, per]); ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 22); ctx.fill(); ctx.stroke(); ctx.setLineDash([])
        if (pack > 0.9) {
          pill(x0, y0 - 22 * px, 'context pack', (pack - 0.9) * 10)
          pill(x0, y1 + 22 * px, `${ANSWER.length} sources cited`, (pack - 0.9) * 10)
        }
      }
      // the time sweep
      if (m === 'temporal-links' && sweep > VB.x && sweep < VB.x + VB.w) {
        const g = ctx.createLinearGradient(0, VB.y + 160, 0, VB.y + 760)
        g.addColorStop(0, brand(0)); g.addColorStop(0.5, brand(0.7)); g.addColorStop(1, brand(0))
        ctx.strokeStyle = g; ctx.lineWidth = 1.5 * px
        ctx.beginPath(); ctx.moveTo(sweep, VB.y + 160); ctx.lineTo(sweep, VB.y + 760); ctx.stroke()
      }
      // sparks (deck: white core, tinted halo)
      sparks = sparks.filter((sp) => {
        sp.t += dt / sp.dur
        if (sp.t >= 1) { sp.done?.(); return false }
        const a = sp.a, b = sp.b
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1
        const cx = mx - (dy / len) * sp.bow, cy = my + (dx / len) * sp.bow
        const u = ease(sp.t), w = 1 - u
        const x = w * w * a.x + 2 * w * u * cx + u * u * b.x, y = w * w * a.y + 2 * w * u * cy + u * u * b.y
        const f = sp.t < 0.12 ? sp.t / 0.12 : sp.t > 0.88 ? (1 - sp.t) / 0.12 : 1
        const sz = sp.big ? 1.5 : 1
        glow(x, y, 16 * px * sz, brand, 0.35 * f)
        ctx.fillStyle = brand(f); ctx.beginPath(); ctx.arc(x, y, 2.6 * px * sz, 0, 6.2832); ctx.fill()
        return true
      })
      // entity names
      if (m === 'knowledge-graph') {
        const a = clamp((t - 700) / 450)
        names.forEach((nm) => { const n = nm.n!; pill(n.x + 12 * px, n.y, nm.text, a * (0.8 + 0.2 * n.hot)) })
      }
      ctx.globalAlpha = 1
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  return <canvas ref={cv} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
}
