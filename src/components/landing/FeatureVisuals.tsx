import { ArrowDownToLine, Binary, Scissors, Waypoints } from 'lucide-react'
import { SOURCE_CATEGORIES } from './integrations'

/**
 * Stage visuals for the feature explorer. Each one takes the selected
 * feature id and changes state to show that feature: rows light up, graph
 * edges switch mode, JSON keys highlight, scope cells toggle. Every label
 * comes from the feature copy itself; nothing here is sample data.
 * State changes use ratel.sh's measured timing (.3s cubic-bezier(.4,0,.2,1)).
 */

export type StageProps = { active: string }

const chip = 'inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground'

/* ── 01 Sources & Ingestion ─────────────────────────────────────────────── */

/** Which sources each feature's copy talks about. */
const SOURCE_FOCUS: Record<string, string[]> = {
  'multi-source': ['repo', 'docs', 'logs'],
  'real-time-sync': ['repo', 'docs', 'logs'],
  'conversation-sources': ['chat'],
  'format-support': ['repo', 'docs'],
  'pipeline': ['repo', 'docs', 'chat', 'logs'],
  'source-deletion': ['repo'],
}

/** The pipeline, in the order the Event-Driven Pipeline copy names it. */
const STEPS = [
  { label: 'Ingestion', icon: ArrowDownToLine, out: '' },
  { label: 'Chunking', icon: Scissors, out: 'chunks' },
  { label: 'Embedding', icon: Binary, out: 'embeddings' },
  { label: 'Graph writes', icon: Waypoints, out: 'graph nodes' },
]
/** Which pipeline steps each feature lights. */
const STEP_FOCUS: Record<string, number[]> = {
  'multi-source': [0, 1, 2, 3],
  'real-time-sync': [0, 1, 2, 3],
  'conversation-sources': [0, 1, 2, 3],
  'format-support': [1],
  'pipeline': [0, 1, 2, 3],
  'source-deletion': [1, 2, 3],
}
const FORMATS = ['Source code', 'Markdown', 'rich documents', 'web pages']

/* Geometry (viewBox 760 x 320) */
const SRC_Y = [46, 102, 158, 214]
const SRC_X = 8, SRC_W = 150, SRC_H = 34
const MERGE = { x: 212, y: 130 }
const STEP_X = [266, 384, 502, 620]
const STEP_Y = 130, NODE = 52

/**
 * Sources & Ingestion as a flow diagram (ratel.sh's pipeline drawing:
 * sources fan into a row of dark step nodes, branches above and below).
 * Each feature lights its own part: which sources, which steps, and the
 * branch its copy names (webhooks loop, retries / dead-letter queue, the
 * formats chunked, the derived data a deletion removes).
 */
export function SourcesStage({ active }: StageProps) {
  const srcOn = SOURCE_FOCUS[active] ?? []
  const stepOn = STEP_FOCUS[active] ?? []
  const del = active === 'source-deletion'
  const trace = (d: string, delay = 0, accent = true) => (
    <path key={`${active}-${d}`} d={d} fill="none" className={accent ? 'cf-trace' : 'cf-trace cf-trace-ink'} pathLength={100} strokeWidth={1.5} style={{ ['--d' as string]: `${delay}s` }} />
  )
  const srcPath = (i: number) => {
    const y = SRC_Y[i] + SRC_H / 2
    return `M${SRC_X + SRC_W},${y} C${(SRC_X + SRC_W + MERGE.x) / 2},${y} ${(SRC_X + SRC_W + MERGE.x) / 2},${MERGE.y} ${MERGE.x},${MERGE.y}`
  }
  const END = 748
  const spine = `M${MERGE.x},${MERGE.y} H${END}`

  return (
    <div className="overflow-x-auto rounded-[10px] border border-border bg-card shadow-card">
      <svg viewBox="0 0 760 320" className="flow block w-full min-w-[620px]" aria-hidden="true">
        {/* base wiring */}
        {SOURCE_CATEGORIES.map((c, i) => (
          <path key={c.id} d={srcPath(i)} fill="none" className="flow-line" data-on={srcOn.includes(c.id)} />
        ))}
        <path d={spine} fill="none" className="flow-line" data-on={stepOn.length > 0} markerEnd="url(#flow-arrow)" />
        <text x={END} y={MERGE.y - 12} textAnchor="end" className="flow-label" data-on={stepOn.length > 0}>indexed context</text>

        {/* webhooks loop (Real-Time Sync): a change at the source feeds the pipeline again */}
        <path d={`M${SRC_X + 40},${SRC_Y[3] + SRC_H} V292 H${STEP_X[0]} V${STEP_Y + NODE / 2 + 48}`} fill="none" className="flow-line" data-on={active === 'real-time-sync'} strokeDasharray="3 4" markerEnd="url(#flow-arrow)" />
        <text x={(SRC_X + 40 + STEP_X[0]) / 2} y={286} textAnchor="middle" className="flow-label" data-on={active === 'real-time-sync'}>webhooks · event pipeline</text>

        {/* retries bump + dead-letter branch (Event-Driven Pipeline) */}
        <path d={`M${STEP_X[1]},${STEP_Y - NODE / 2} C${STEP_X[1]},${STEP_Y - 80} ${STEP_X[2]},${STEP_Y - 80} ${STEP_X[2]},${STEP_Y - NODE / 2}`} fill="none" className="flow-line" data-on={active === 'pipeline'} />
        <text x={(STEP_X[1] + STEP_X[2]) / 2} y={STEP_Y - 74} textAnchor="middle" className="flow-label" data-on={active === 'pipeline'}>automatic retries</text>
        <path d={`M${STEP_X[2]},${STEP_Y + NODE / 2 + 26} V${STEP_Y + 104}`} fill="none" className="flow-line" data-on={active === 'pipeline'} strokeDasharray="3 4" />
        <rect x={STEP_X[2] - 62} y={STEP_Y + 104} width={124} height={26} rx={13} className="flow-pill" data-on={active === 'pipeline'} />
        <text x={STEP_X[2]} y={STEP_Y + 121} textAnchor="middle" className="flow-label flow-mono" data-on={active === 'pipeline'}>dead-letter queue</text>

        {/* lit traces for the active feature */}
        {!del && SOURCE_CATEGORIES.map((c, i) => (srcOn.includes(c.id) ? trace(srcPath(i), i * 0.06) : null))}
        {!del && stepOn.length > 0 && trace(`M${MERGE.x},${MERGE.y} H${END}`, 0.35)}
        {active === 'real-time-sync' && trace(`M${SRC_X + 40},${SRC_Y[3] + SRC_H} V292 H${STEP_X[0]} V${STEP_Y + NODE / 2 + 48}`, 0)}
        {active === 'pipeline' && trace(`M${STEP_X[1]},${STEP_Y - NODE / 2} C${STEP_X[1]},${STEP_Y - 80} ${STEP_X[2]},${STEP_Y - 80} ${STEP_X[2]},${STEP_Y - NODE / 2}`, 0.8)}
        {del && trace(`M${END},${MERGE.y} H${MERGE.x}`, 0)}
        {del && trace(`M${MERGE.x},${MERGE.y} C${(SRC_X + SRC_W + MERGE.x) / 2},${MERGE.y} ${(SRC_X + SRC_W + MERGE.x) / 2},${SRC_Y[0] + SRC_H / 2} ${SRC_X + SRC_W},${SRC_Y[0] + SRC_H / 2}`, 0.45)}

        {/* sources */}
        {SOURCE_CATEGORIES.map((c, i) => {
          const on = srcOn.includes(c.id)
          return (
            <g key={c.id} className="flow-src" data-on={on} data-del={del && on}>
              <rect x={SRC_X} y={SRC_Y[i]} width={SRC_W} height={SRC_H} rx={9} />
              <c.icon x={SRC_X + 11} y={SRC_Y[i] + 10} width={14} height={14} className="flow-ico" />
              <text x={SRC_X + 33} y={SRC_Y[i] + 21.5}>{c.name}</text>
            </g>
          )
        })}

        {/* steps */}
        {STEPS.map((st, k) => {
          const on = stepOn.includes(k)
          const x = STEP_X[k] - NODE / 2, y = STEP_Y - NODE / 2
          return (
            <g key={st.label} className="flow-step" data-on={on} style={{ ['--d' as string]: `${0.35 + k * 0.12}s` }}>
              <rect x={x} y={y} width={NODE} height={NODE} rx={13} />
              <st.icon x={STEP_X[k] - 11} y={STEP_Y - 11} width={22} height={22} className="flow-step-ico" />
              <text x={STEP_X[k]} y={STEP_Y + NODE / 2 + 18} textAnchor="middle" className="flow-num">0{k + 1}</text>
              <text x={STEP_X[k]} y={STEP_Y + NODE / 2 + 36} textAnchor="middle" className="flow-name">{st.label}</text>
              {del && st.out && (
                <g className="flow-out">
                  <text x={STEP_X[k]} y={STEP_Y + NODE / 2 + 62} textAnchor="middle" className="flow-label flow-mono" data-on="true">{st.out}</text>
                  <line x1={STEP_X[k] - 34} x2={STEP_X[k] + 34} y1={STEP_Y + NODE / 2 + 58} y2={STEP_Y + NODE / 2 + 58} className="flow-strike" style={{ ['--d' as string]: `${0.3 + k * 0.15}s` }} />
                </g>
              )}
            </g>
          )
        })}

        {/* formats chunked (Broad Format Support) */}
        {active === 'format-support' && (
          <g className="stage-fade">
            {FORMATS.map((f, k) => (
              <text key={f} x={STEP_X[1]} y={STEP_Y + NODE / 2 + 62 + k * 16} textAnchor="middle" className="flow-label flow-mono" data-on="true">{f}</text>
            ))}
          </g>
        )}

        <defs>
          <marker id="flow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8" fill="none" stroke="currentColor" className="flow-arrow" />
          </marker>
        </defs>
      </svg>
      {active === 'format-support' && (
        <p className="stage-in border-t border-border px-4 py-2.5 text-[13px] text-muted-foreground">chunked at natural boundaries</p>
      )}
      {active === 'source-deletion' && (
        <p className="stage-in border-t border-border px-4 py-2.5 text-[13px] text-muted-foreground">No orphaned context.</p>
      )}
    </div>
  )
}

/* ── 02 Intelligence Layer ──────────────────────────────────────────────── */

const COLS = [60, 180, 300]
const NODES: { c: number; y: number; k: 'code' | 'doc' }[] = [
  { c: 0, y: 44, k: 'code' }, { c: 0, y: 104, k: 'doc' }, { c: 0, y: 164, k: 'code' },
  { c: 1, y: 44, k: 'doc' }, { c: 1, y: 104, k: 'code' }, { c: 1, y: 164, k: 'doc' },
  { c: 2, y: 74, k: 'code' }, { c: 2, y: 134, k: 'doc' },
]
const LINKS: [number, number][] = [[0, 4], [1, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [0, 1], [3, 4]]
/** Nodes a single query pulls into one context pack (capsule view). */
const PACK = [3, 4, 6, 7]

export function GraphStage({ active }: StageProps) {
  const p = (i: number) => ({ x: COLS[NODES[i].c], y: NODES[i].y })
  const mode = active
  const linkOn = (a: number, b: number) => {
    if (mode === 'embeddings') return false
    if (mode === 'cross-source-links') return NODES[a].k !== NODES[b].k
    if (mode === 'context-capsules') return PACK.includes(a) && PACK.includes(b)
    return true
  }
  const nodeOn = (i: number) => (mode === 'context-capsules' ? PACK.includes(i) : true)
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-card shadow-card">
      <div className="flex items-center justify-end gap-3 border-b border-border px-4 py-2 font-mono text-xs text-subtle">
        <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 bg-foreground/80" />code</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 border border-foreground/60" />docs</span>
      </div>
      <svg viewBox="0 0 360 220" className="graph-t mx-auto block w-full max-w-[440px]" data-mode={mode} aria-hidden="true">
        {mode === 'temporal-links' && COLS.map((x) => (
          <line key={x} x1={x} y1={20} x2={x} y2={188} stroke="hsl(var(--foreground) / .08)" strokeDasharray="2 4" />
        ))}
        <line x1={24} y1={202} x2={336} y2={202} stroke="hsl(var(--foreground) / .14)" />
        <text x={336} y={214} textAnchor="end" className="fill-subtle font-mono text-[9px]">{mode === 'temporal-links' ? 'time →' : ''}</text>
        {mode === 'context-capsules' && (
          <rect x={160} y={26} width={164} height={130} rx={12} fill="hsl(var(--foreground) / .03)" stroke="hsl(var(--brand) / .6)" strokeDasharray="4 4" className="stage-fade" />
        )}
        {LINKS.map(([a, b], i) => {
          const A = p(a), B = p(b)
          const mx = A.x === B.x ? A.x : (A.x + B.x) / 2
          const d = A.x === B.x ? `M${A.x},${A.y} V${B.y}` : `M${A.x},${A.y} H${mx} V${B.y} H${B.x}`
          const on = linkOn(a, b)
          const cross = NODES[a].k !== NODES[b].k
          return (
            <path
              key={i}
              d={d}
              fill="none"
              className="stage-link"
              data-on={on}
              data-accent={on && mode === 'cross-source-links' && cross}
            />
          )
        })}
        {NODES.map((n, i) => (
          <rect
            key={i}
            x={COLS[n.c] - 5}
            y={n.y - 5}
            width={10}
            height={10}
            rx={2}
            className={`stage-node g-${n.k}`}
            data-on={nodeOn(i)}
            data-pulse={mode === 'embeddings'}
            style={{
              ['--d' as string]: `${i * 0.12}s`,
              ['--age' as string]: mode === 'temporal-links' ? (n.c === 2 ? 1 : n.c === 1 ? 0.7 : 0.4) : 1,
            }}
          />
        ))}
        {mode === 'temporal-links' && <line x1={0} y1={20} x2={0} y2={188} stroke="hsl(var(--brand))" strokeWidth={1} className="g-scan" />}
        {mode === 'context-capsules' && (
          <text x={242} y={170} textAnchor="middle" className="fill-subtle font-mono text-[9px]">sources cited</text>
        )}
      </svg>
    </div>
  )
}

/* ── 03 Agent Interface ─────────────────────────────────────────────────── */

const KEY_FOCUS: Record<string, string[]> = {
  'agent-tool-call': ['chunks', 'entities', 'relationships'],
  'mcp-server': ['chunks', 'entities', 'relationships'],
  'grounded-answers': ['chunks'],
  'multi-domain': ['chunks'],
  'graph-traversal': ['relationships'],
  'structured-context': ['chunks', 'entities', 'relationships'],
}

export function ToolStage({ active }: StageProps) {
  const on = KEY_FOCUS[active] ?? []
  const key = (s: string) => (
    <span className="stage-key" data-on={on.includes(s)}>&quot;{s}&quot;</span>
  )
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[10px] border border-border bg-card font-mono text-[12.5px] leading-[1.75] shadow-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-subtle">
          <span>MCP · get_context</span>
          <span>structured</span>
        </div>
        <pre className="overflow-hidden px-4 py-4 text-muted-foreground">
{`{
  `}{key('chunks')}{`: [ … ],
  `}{key('entities')}{`: [ … ],
  `}{key('relationships')}{`: [ … ]
}`}
        </pre>
      </div>
      {active === 'multi-domain' && (
        <p className="stage-in flex flex-wrap gap-2">
          {['code', 'documentation', 'conversations', 'logs'].map((d) => <span key={d} className={chip}>{d}</span>)}
        </p>
      )}
      {active === 'mcp-server' && (
        <p className="stage-in flex flex-wrap gap-2">
          {['Cursor', 'Windsurf', 'Claude Desktop'].map((d) => <span key={d} className={chip}>{d}</span>)}
        </p>
      )}
    </div>
  )
}

/* ── 04 Security & Scale ────────────────────────────────────────────────── */

const ROLES = ['agent_a', 'agent_b', 'agent_c']
/** Illustrative scope matrix: filled = allowed, outline = not granted. */
const GRANTS = [
  [1, 1, 1],
  [1, 1, 1],
  [0, 1, 1],
  [1, 1, 0],
]

/** Terms each security feature's copy names, shown as chips under the matrix. */
const SEC_TERMS: Record<string, string[]> = {
  'granular-security': ['Row-level security', 'explicit scoping'],
  'team-collaboration': ['Shared workspaces', 'role-based access', 'read-only seats'],
  'low-latency': ['vector search', 'graph traversal', 'multi-hop queries'],
  'observability': ['Structured logs', 'correlation IDs'],
  'enterprise-controls': ['SAML/SSO', 'VPC/IP isolation', 'SLA'],
  'no-training': ['never used to train models', 'encrypted in transit and at rest'],
}

export function ScopeStage({ active }: StageProps) {
  const matrix = active === 'granular-security' || active === 'team-collaboration'
  return (
    <div className="space-y-4">
      <div className="stage-row overflow-hidden rounded-[10px] border border-border bg-card px-4 py-3 shadow-card" data-dim={!matrix}>
        <div className="grid grid-cols-[1fr_repeat(3,4.5rem)] items-center gap-y-2.5 text-xs">
          <span />
          {ROLES.map((r) => <span key={r} className="text-center font-mono text-xs text-subtle">{r}</span>)}
          {SOURCE_CATEGORIES.map((c, ri) => (
            <div key={c.id} className="contents">
              <span className="flex items-center gap-2 text-sm text-foreground">
                <c.icon className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />{c.name}
              </span>
              {GRANTS[ri].map((g, ci) => (
                <span key={ci} className="flex justify-center">
                  <i
                    className={`scope-cell block h-3 w-3 rounded-[3px] ${g ? 'is-on' : ''}`}
                    style={{ ['--d' as string]: `${0.1 + ci * 0.12 + ri * 0.05}s` }}
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p key={active} className="stage-in flex flex-wrap gap-2">
        {(SEC_TERMS[active] ?? []).map((t) => <span key={t} className={chip}>{t}</span>)}
      </p>
    </div>
  )
}

export const STAGES: Record<string, React.ComponentType<StageProps>> = {
  sources: SourcesStage,
  intelligence: GraphStage,
  interfaces: ToolStage,
  security: ScopeStage,
}
