'use client'

import { useState } from 'react'
import { LOGO_PATH, LOGO_TRANSFORM } from '@/components/brand/logo-path'
import { AgentLogo } from './AgentLogos'
import { AGENTS, ANSWER, useAgent } from './agent-context'
import { BRAIN_ANCHORS, BRAIN_ROUTES } from './brain-routes'
import { SOURCE_CATEGORIES } from './integrations'
import { featureGroups } from './LandingFeatures'
import { useInView } from './Reveal'

/**
 * Where the hero's zoom lands: inside the ConFuse mark. The brain's own
 * strokes are the knowledge graph (nodes sit on the stroke junctions, edges
 * follow the strokes), fed by the hero's sources on the right and read by
 * its agents on the left. Each Intelligence Layer feature changes what the
 * graph shows. Copy is the feature catalogue's, verbatim; the four named
 * nodes are the pieces the hero's example answer cites.
 */
const group = featureGroups.find((g) => g.id === 'intelligence')!

type Cat = 'repo' | 'docs' | 'chat' | 'logs'
type P = readonly [number, number]
/** p: junction on the strokes; emb: where it sits in vector space (similar meaning, close together); cite: the hero answer line it holds. */
const NODES: { p: P; cat: Cat; emb: P; cite?: number }[] = [
  { p: [324, 496], cat: 'repo', emb: [360, 600] },
  { p: [586, 562], cat: 'repo', emb: [430, 556] },
  { p: [706, 616], cat: 'repo', emb: [590, 640], cite: 0 },
  { p: [868, 520], cat: 'docs', emb: [930, 552] },
  { p: [978, 506], cat: 'docs', emb: [770, 616], cite: 1 },
  { p: [1056, 526], cat: 'docs', emb: [1000, 600] },
  { p: [1142, 628], cat: 'docs', emb: [880, 626] },
  { p: [196, 566], cat: 'repo', emb: [300, 664] },
  { p: [578, 688], cat: 'chat', emb: [470, 640] },
  { p: [500, 776], cat: 'chat', emb: [760, 770], cite: 2 },
  { p: [416, 814], cat: 'chat', emb: [960, 818] },
  { p: [300, 822], cat: 'chat', emb: [360, 864] },
  { p: [870, 654], cat: 'logs', emb: [1010, 704] },
  { p: [1012, 748], cat: 'repo', emb: [446, 904] },
  { p: [1046, 820], cat: 'logs', emb: [878, 868] },
  { p: [712, 880], cat: 'logs', emb: [306, 784] },
  { p: [576, 946], cat: 'logs', emb: [1052, 872] },
  { p: [826, 920], cat: 'logs', emb: [404, 800] },
  { p: [920, 840], cat: 'logs', emb: [590, 790], cite: 3 },
]
const CITED = NODES.map((n, i) => (n.cite !== undefined ? i : -1)).filter((i) => i >= 0)
const byCite = (c: number) => NODES.findIndex((n) => n.cite === c)

/** Ports: where the hero's agents (left) and sources (right) meet the mark. */
const PORTS: Record<string, P> = Object.fromEntries([
  ...BRAIN_ANCHORS.L.map((p, i) => [`L${i}`, p as P]),
  ...BRAIN_ANCHORS.R.map((p, i) => [`R${i}`, p as P]),
])
/** Same mapping as the hero diagram: repositories, docs + conversations, logs. */
const SRC_PORT: Record<Cat, number> = { repo: 0, docs: 1, chat: 1, logs: 2 }

/** Edges: each stroke between two consecutive junctions, following the stroke. */
type Edge = { a: string; b: string; d: string }
const EDGES: Edge[] = (() => {
  const id = new Map<string, string>()
  NODES.forEach((n, i) => id.set(n.p.join(), String(i)))
  Object.entries(PORTS).forEach(([k, p]) => id.set(p.join(), k))
  const seen = new Set<string>()
  const out: Edge[] = []
  for (const route of Object.values(BRAIN_ROUTES)) {
    let from = -1
    route.forEach((pt, j) => {
      const k = id.get(pt.join())
      if (k === undefined) return
      if (from >= 0) {
        const a = id.get(route[from].join())!
        const key = [a, k].sort().join('|')
        if (!seen.has(key) && a !== k) {
          seen.add(key)
          out.push({ a, b: k, d: 'M' + route.slice(from, j + 1).map((q) => q.join(' ')).join(' L') })
        }
      }
      from = j
    })
  }
  return out
})()

/** Shortest walk along the strokes (BFS), as the set of edges it uses. */
function walk(from: string, to: string): Set<number> {
  const prev = new Map<string, [string, number]>([[from, ['', -1]]])
  const q = [from]
  while (q.length) {
    const cur = q.shift()!
    if (cur === to) break
    EDGES.forEach((e, i) => {
      const nxt = e.a === cur ? e.b : e.b === cur ? e.a : null
      if (nxt && !prev.has(nxt)) {
        prev.set(nxt, [cur, i])
        q.push(nxt)
      }
    })
  }
  const used = new Set<number>()
  let c = to
  while (prev.has(c) && prev.get(c)![1] >= 0) {
    const [p, i] = prev.get(c)!
    used.add(i)
    c = p
  }
  return used
}
const ROOT = String(byCite(0))
/** Graph traversal from the first hit to the other cited pieces. */
const TRAVERSE = new Set([1, 2, 3].flatMap((c) => [...walk(ROOT, String(byCite(c)))]))
/** Semantic links between chunks of different sources (stored alongside the strokes). */
const SEMANTIC: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 3], [0, 2]].map(([a, b]) => [byCite(a), byCite(b)])

const arc = (a: P, b: P, bend = 0.22) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1]
  return `M${a[0]} ${a[1]} Q${mx - dy * bend} ${my + dx * bend} ${b[0]} ${b[1]}`
}

/* viewBox: the logo's own box, widened for the port marks */
const VB = { x: 40, y: 262, w: 1240, h: 868 }
const at = (x: number, y: number) => ({ left: `${((x - VB.x) / VB.w) * 100}%`, top: `${((y - VB.y) / VB.h) * 100}%` })
const CAT = Object.fromEntries(SOURCE_CATEGORIES.map((c) => [c.id, c])) as Record<Cat, (typeof SOURCE_CATEGORIES)[number]>

function NodeMark({ cat }: { cat: Cat }) {
  // one shape per source, so the legend reads without colour
  if (cat === 'repo') return <rect x={-9} y={-9} width={18} height={18} rx={3} className="ib-fill" />
  if (cat === 'docs') return <rect x={-8} y={-8} width={16} height={16} rx={3} className="ib-hollow" />
  if (cat === 'chat') return <circle r={9.5} className="ib-fill" />
  return <path d="M0 -11 L10 7 L-10 7 Z" className="ib-hollow" />
}

function BrainGraph({ mode, visible }: { mode: string; visible: boolean }) {
  const { selected, focus } = useAgent()
  const port = `L${Math.min(focus, 2)}`
  const query = walk(port, ROOT)
  const emb = mode === 'embeddings'
  const lit = (i: number) => {
    if (mode === 'hybrid-retrieval' || mode === 'context-capsules') return TRAVERSE.has(i) || query.has(i)
    return false
  }
  const nodeOn = (i: number) => {
    if (mode === 'context-capsules') return NODES[i].cite !== undefined
    return true
  }
  const strokesOn = mode === 'knowledge-graph' || mode === 'hybrid-retrieval' || mode === 'temporal-links' || mode === 'cross-source-links'

  return (
    <div className="relative mx-auto aspect-[1240/868] w-full max-w-[calc(min(520px,54vh)*1.4286)]" data-mode={mode} data-visible={visible}>
      <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {/* the mark itself, as the ground the graph lives on */}
        <path d={LOGO_PATH} transform={LOGO_TRANSFORM} fillRule="evenodd" className="ib-mark" data-dim={emb} />

        {/* vector space: faint axes while the chunks sit by meaning */}
        <g className="ib-fade" data-on={emb}>
          {[520, 660, 800, 940].map((y) => <line key={y} x1={240} x2={1110} y1={y} y2={y} className="ib-grid" />)}
          {[300, 500, 700, 900, 1100].map((x) => <line key={x} x1={x} x2={x} y1={500} y2={950} className="ib-grid" />)}
        </g>

        {/* temporal axis */}
        <g className="ib-fade" data-on={mode === 'temporal-links'}>
          <line x1={200} x2={1120} y1={1000} y2={1000} className="ib-axis" />
          <text x={1120} y={1036} textAnchor="end" className="ib-label">time →</text>
          <line x1={0} x2={0} y1={470} y2={990} className="ib-scan" />
        </g>

        {/* edges = the strokes between junctions */}
        <g className="ib-fade" data-on={!emb}>
          {EDGES.map((e, i) => (
            <path
              key={`${mode === 'knowledge-graph' ? 'kg' : 'e'}-${i}`}
              d={e.d}
              pathLength={1}
              className="ib-edge"
              data-on={strokesOn}
              data-lit={lit(i)}
              data-draw={mode === 'knowledge-graph' && visible}
              style={{ ['--d' as string]: `${(i % 14) * 45}ms` }}
            />
          ))}
        </g>

        {/* cross-source semantic links */}
        <g className="ib-fade" data-on={mode === 'cross-source-links'}>
          {SEMANTIC.map(([a, b], i) => (
            <path key={i} d={arc(NODES[a].p, NODES[b].p)} className="ib-semantic" style={{ ['--d' as string]: `${i * 120}ms` }} />
          ))}
        </g>

        {/* temporal dependency: the change and the decision around it */}
        <g className="ib-fade" data-on={mode === 'temporal-links'}>
          <path d={arc(NODES[byCite(2)].p, NODES[byCite(0)].p, -0.28)} className="ib-semantic" />
          <text x={NODES[byCite(0)].p[0]} y={NODES[byCite(0)].p[1] - 34} textAnchor="middle" className="ib-label ib-on">change</text>
          <text x={NODES[byCite(2)].p[0]} y={NODES[byCite(2)].p[1] + 50} textAnchor="middle" className="ib-label ib-on">decision</text>
        </g>

        {/* hybrid: the vector hits and the walk along the graph */}
        <g className="ib-fade" data-on={mode === 'hybrid-retrieval'}>
          {[0, 1].map((c) => {
            const [x, y] = NODES[byCite(c)].p
            return <circle key={c} cx={x} cy={y} r={34} className="ib-ring" />
          })}
          <text x={NODES[byCite(1)].p[0]} y={NODES[byCite(1)].p[1] - 50} textAnchor="middle" className="ib-label ib-on">vector search</text>
          <text x={NODES[byCite(3)].p[0] + 4} y={NODES[byCite(3)].p[1] + 56} textAnchor="middle" className="ib-label ib-on">graph traversal</text>
        </g>

        {/* chunks */}
        {NODES.map((n, i) => {
          const [x, y] = emb ? n.emb : n.p
          return (
            <g
              key={i}
              className="ib-node"
              data-on={nodeOn(i)}
              data-cited={n.cite !== undefined && mode !== 'knowledge-graph' && mode !== 'temporal-links'}
              data-pulse={emb}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                ['--d' as string]: `${i * 90}ms`,
                ['--t' as string]: `${((n.p[0] - 180) / 1000) * 2.4}s`,
              }}
            >
              <NodeMark cat={n.cat} />
            </g>
          )
        })}

        {/* entity names: the pieces the hero's answer cites */}
        {CITED.map((i) => {
          const n = NODES[i]
          const [x, y] = emb ? n.emb : n.p
          const show = mode === 'knowledge-graph' || mode === 'embeddings' || mode === 'context-capsules'
          const below = n.cite === 2 || n.cite === 3
          return (
            <text
              key={i}
              x={0}
              y={0}
              textAnchor="middle"
              className="ib-label ib-name"
              data-on={show}
              style={{ transform: `translate(${x}px, ${y + (below ? (emb ? 42 : 46) : emb ? -26 : -30)}px)` }}
            >
              {ANSWER[n.cite!].cite}
            </text>
          )
        })}
      </svg>

      {/* agents at the left ports, sources at the right ones: same as the hero */}
      {AGENTS.map((a, i) => {
        const [x, y] = BRAIN_ANCHORS.L[i]
        const on = selected.includes(i)
        return (
          <span
            key={a}
            className="ib-port absolute -translate-x-full -translate-y-1/2 pr-3"
            data-on={on}
            data-focus={on && `L${i}` === port && (mode === 'hybrid-retrieval' || mode === 'context-capsules')}
            style={at(x, y)}
            title={a}
          >
            <AgentLogo name={a} className="h-[clamp(12px,1.6vw,20px)] w-[clamp(12px,1.6vw,20px)]" />
          </span>
        )
      })}
      {(['repo', 'docs', 'chat', 'logs'] as Cat[]).map((c) => {
        const [x, y] = BRAIN_ANCHORS.R[SRC_PORT[c]]
        const shift = c === 'docs' ? -30 : c === 'chat' ? 30 : 0
        const Icon = CAT[c].icon
        return (
          <span key={c} className="ib-port absolute -translate-y-1/2 pl-3" data-on="true" style={at(x, y + shift)} title={CAT[c].name}>
            <Icon className="h-[clamp(11px,1.4vw,17px)] w-[clamp(11px,1.4vw,17px)]" strokeWidth={1.6} />
          </span>
        )
      })}

      {/* context capsule: the assembled pack the agent receives */}
      <div
        className="ib-capsule absolute bottom-[2%] left-0 hidden w-[230px] rounded-xl border border-border bg-card p-3 shadow-card md:block"
        data-on={mode === 'context-capsules'}
      >
        <Capsule />
      </div>
    </div>
  )
}

function Capsule() {
  return (
    <>
      <p className="mb-2 flex items-center justify-between font-mono text-[11px] text-subtle">
        <span>context pack</span>
        <span>sources cited</span>
      </p>
      <ul className="space-y-1.5">
        {ANSWER.map((a, i) => {
          const Icon = SOURCE_CATEGORIES[i].icon
          return (
            <li key={a.cite} className="flex items-center gap-2 text-[12.5px]">
              <Icon className="h-3.5 w-3.5 shrink-0 text-subtle" strokeWidth={1.6} />
              <span className="truncate font-mono">{a.cite}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function InsideConFuse() {
  const [active, setActive] = useState(group.features[0].id)
  const [ref, visible] = useInView<HTMLDivElement>()
  const feature = group.features.find((f) => f.id === active) ?? group.features[0]
  const tabsId = 'tabs-inside'

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = group.features.length
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i - 1 + n) % n : -1
    if (next < 0) return
    e.preventDefault()
    setActive(group.features[next].id)
    document.getElementById(`${tabsId}-${group.features[next].id}`)?.focus()
  }

  return (
    <section id="whats-confuse" data-testid="feature-group-intelligence" className="relative scroll-mt-16 pt-6 md:pt-10">
      <div className="mb-6 grid gap-3 md:mb-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-16">
        <div>
          <p className="eyebrow mb-4 text-subtle">{group.label}</p>
          <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-4xl">{group.title}</h2>
        </div>
        <p className="max-w-md text-lg leading-relaxed text-muted-foreground">{group.subtitle}</p>
      </div>

      <div ref={ref} className="frame overflow-hidden">
        <div className="window-bar bg-card/70">
          <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="flex-1 text-center text-[13px] text-muted-foreground">{group.label}</span>
          <span className="hidden w-[52px] sm:block" aria-hidden="true" />
        </div>
        <div className="grid md:grid-cols-[280px_minmax(0,1fr)]">
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label={group.label}
            className="flex gap-1 overflow-x-auto border-b border-border bg-muted/70 p-2 md:flex-col md:overflow-visible md:border-b-0 md:border-r md:p-3"
          >
            {group.features.map((f, i) => {
              const on = f.id === active
              return (
                <button
                  key={f.id}
                  id={`${tabsId}-${f.id}`}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  aria-controls={`${tabsId}-panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setActive(f.id)}
                  onKeyDown={(e) => onKey(e, i)}
                  data-testid={`feature-${f.id}`}
                  className="side-item shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-left text-[14px] md:whitespace-normal"
                >
                  {f.title}
                  {on && <span key={f.id} className="stage-in mt-1 hidden text-[13px] leading-snug text-muted-foreground md:block">{f.description}</span>}
                </button>
              )
            })}
          </div>
          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${active}`} className="min-w-0 p-4 sm:p-6">
            <p key={active} className="stage-in mb-4 text-[15px] leading-relaxed text-muted-foreground md:hidden">{feature.description}</p>
            <BrainGraph mode={active} visible={visible} />
            {active === 'context-capsules' && (
              <div className="stage-in mt-4 rounded-xl border border-border bg-card p-3 shadow-card md:hidden">
                <Capsule />
              </div>
            )}
            <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-subtle">
              {(['repo', 'docs', 'chat', 'logs'] as Cat[]).map((c) => (
                <li key={c} className="inline-flex items-center gap-1.5">
                  <svg viewBox="-12 -12 24 24" className="h-2.5 w-2.5 overflow-visible" aria-hidden="true"><NodeMark cat={c} /></svg>
                  {CAT[c].name.toLowerCase()}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
