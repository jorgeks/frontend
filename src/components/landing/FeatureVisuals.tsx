import { SOURCE_CATEGORIES, iconTone } from './integrations'

/**
 * Stage visuals for the feature explorer. Each one takes the selected
 * feature id and changes state to show that feature: rows light up, graph
 * edges switch mode, JSON keys highlight, scope cells toggle. Every label
 * comes from the feature copy itself; nothing here is sample data.
 * State changes use ratel.sh's measured timing (.3s cubic-bezier(.4,0,.2,1)).
 */

export type StageProps = { active: string }

/** 5x5 dot matrix with a diagonal stepped scan (Linear-style loader). */
function DotMatrix({ offset = 0 }: { offset?: number }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const c = i % 5, r = Math.floor(i / 5)
        return (
          <circle
            key={i}
            cx={2 + c * 3}
            cy={2 + r * 3}
            r={1}
            className="dm-dot"
            style={{ ['--d' as string]: `${((c + r) * 0.2 + offset).toFixed(2)}s` }}
          />
        )
      })}
    </svg>
  )
}

const chip = 'inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground'
const mono = 'font-mono text-[11.5px]'

/* ── 01 Sources & Ingestion ─────────────────────────────────────────────── */

/** Which source rows each feature's copy talks about. */
const SOURCE_FOCUS: Record<string, string[]> = {
  'multi-source': ['repo', 'docs', 'logs'],
  'real-time-sync': ['repo', 'docs', 'chat', 'logs'],
  'conversation-sources': ['chat'],
  'format-support': ['repo', 'docs'],
  'pipeline': ['repo', 'docs', 'chat', 'logs'],
  'source-deletion': ['repo'],
}

const PIPELINE = ['Ingestion', 'chunking', 'embedding', 'graph writes']
const FORMATS = ['Source code', 'Markdown', 'rich documents', 'web pages']
const DERIVED = ['chunks', 'embeddings', 'graph nodes']

export function SourcesStage({ active }: StageProps) {
  const on = SOURCE_FOCUS[active] ?? []
  const syncing = active === 'real-time-sync' || active === 'pipeline'
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-card shadow-card">
        {SOURCE_CATEGORIES.map((c, i) => {
          const lit = on.includes(c.id)
          const removed = active === 'source-deletion' && lit
          return (
            <li key={c.id} className="stage-row flex items-center gap-3 px-4 py-3" data-dim={!lit}>
              <c.icon className="h-4 w-4 shrink-0 text-subtle" aria-hidden="true" />
              <span className={`text-sm font-medium ${removed ? 'stage-strike' : ''}`}>{c.name}</span>
              <span className="hidden flex-1 flex-wrap gap-1.5 sm:flex">
                {lit && c.items.map((it) => (
                  <span key={it.label} className={chip}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.icon && <img src={it.icon} alt="" className={`h-3.5 w-3.5 object-contain ${iconTone(it.icon)}`} />}
                    {it.label}
                  </span>
                ))}
              </span>
              <span className="ml-auto">{syncing && lit ? <DotMatrix offset={i * 0.7} /> : null}</span>
            </li>
          )
        })}
      </ul>

      {active === 'real-time-sync' && (
        <p className="stage-in flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          <span className={`${chip} ${mono}`}>webhooks</span>→<span className={`${chip} ${mono}`}>event pipeline</span>→ indexed context
        </p>
      )}
      {active === 'pipeline' && (
        <div className="stage-in space-y-2">
          <ol className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            {PIPELINE.map((st, k) => (
              <li key={st} className="inline-flex items-center gap-2">
                <span className={`${chip} ${mono} stage-step`} style={{ ['--d' as string]: `${k * 0.18}s` }}>{st}</span>
                {k < PIPELINE.length - 1 && <span aria-hidden="true">→</span>}
              </li>
            ))}
          </ol>
          <p className="flex flex-wrap gap-2 text-[13px]">
            <span className={`${chip} ${mono}`}>automatic retries</span>
            <span className={`${chip} ${mono}`}>dead-letter queue</span>
          </p>
        </div>
      )}
      {active === 'format-support' && (
        <div className="stage-in space-y-3">
          <p className="flex flex-wrap gap-2">{FORMATS.map((f) => <span key={f} className={chip}>{f}</span>)}</p>
          <div className="flex gap-1" aria-hidden="true">
            {[22, 14, 30, 18, 16].map((w, k) => (
              <span key={k} className="stage-step h-2 rounded-full bg-foreground/15" style={{ width: `${w}%`, ['--d' as string]: `${k * 0.1}s` }} />
            ))}
          </div>
          <p className="text-[13px] text-muted-foreground">chunked at natural boundaries</p>
        </div>
      )}
      {active === 'source-deletion' && (
        <p className="stage-in flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          {DERIVED.map((d, k) => (
            <span key={d} className={`${chip} ${mono} stage-strike`} style={{ ['--d' as string]: `${0.2 + k * 0.15}s` }}>{d}</span>
          ))}
          <span>No orphaned context.</span>
        </p>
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
