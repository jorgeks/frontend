import { ArrowDownToLine, Binary, Scissors, Waypoints } from 'lucide-react'
import { SOURCE_CATEGORIES } from './integrations'
import { Check } from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'
import { AgentLogo } from './AgentLogos'
import { AGENTS, ANSWER, INTRO, PLAN, QUESTION } from './agent-context'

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

/* ── 03 Agent Interface ─────────────────────────────────────────────────── */

/**
 * The demo's chat, finished: the same task, the get_context call and the
 * cited reply. Each feature lights the part of it that its copy talks about.
 */
const CHAT_FOCUS: Record<string, 'call' | 'cites' | 'agents' | 'all'> = {
  'agent-tool-call': 'call',
  'mcp-server': 'agents',
  'grounded-answers': 'cites',
  'multi-domain': 'cites',
  'graph-traversal': 'call',
  'structured-context': 'all',
}

export function ToolStage({ active }: StageProps) {
  const on = CHAT_FOCUS[active] ?? 'all'
  const lit = (part: 'call' | 'cites' | 'agents') => on === 'all' || on === part
  return (
    <div className="space-y-4">
      <div data-app="cursor" className="cf-chat overflow-hidden rounded-[12px] border border-border bg-card text-[12.5px] leading-snug shadow-card">
        <div className="cf-chat-head flex items-center gap-1 border-b border-border px-2.5 py-2 text-[12px] text-muted-foreground">
          {AGENTS.map((a, i) => (
            <span
              key={a}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 transition-[opacity,background-color] duration-300 ${i === 0 ? 'bg-foreground/[0.06] text-foreground' : ''} ${i === 0 || lit('agents') ? 'opacity-100' : 'opacity-0'}`}
            >
              <AgentLogo name={a} className="h-3.5 w-3.5" />{a}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-2.5 px-3.5 py-3">
          <div className="cf-bubble ml-auto w-fit max-w-[92%] rounded-[10px] px-3 py-2">{QUESTION}</div>
          <div className="chat-part flex items-center gap-2 rounded-[12px] border border-border px-3 py-2 font-mono text-[11px]" data-on={lit('call')}>
            <LogoMark className="h-[13px] w-auto text-foreground" />
            <span className="text-foreground">ConFuse · get_context</span>
            <span className="ml-auto flex items-center gap-2.5 text-foreground">
              {SOURCE_CATEGORIES.map((c) => (
                <span key={c.id} title={c.name} className="relative inline-flex">
                  <c.icon className="h-3 w-3" aria-hidden="true" />
                  <span className="absolute -bottom-[3px] -right-[5px] inline-flex h-[8px] w-[8px] items-center justify-center rounded-full bg-foreground text-background ring-[1.5px] ring-card" aria-hidden="true">
                    <Check className="h-[6px] w-[6px]" strokeWidth={4} />
                  </span>
                </span>
              ))}
            </span>
          </div>
          <div className="flex gap-2.5">
            <AgentLogo name="Cursor" className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-muted-foreground">{INTRO}</p>
              {ANSWER.map((l, i) => {
                const C = SOURCE_CATEGORIES[i].icon
                return (
                  <p key={i}>
                    {l.text}
                    <span className="chat-part ml-1 inline-flex translate-y-[-1px] items-center gap-1 whitespace-nowrap rounded-md border border-border px-1.5 align-middle font-mono text-[10px] text-muted-foreground" data-on={lit('cites')}>
                      <C className="h-2.5 w-2.5" aria-hidden="true" />{l.cite}
                    </span>
                  </p>
                )
              })}
              <p className="pt-0.5">{PLAN}</p>
            </div>
          </div>
        </div>
      </div>
      {active === 'multi-domain' && (
        <p className="stage-in flex flex-wrap gap-2">
          {['code', 'documentation', 'conversations', 'logs'].map((d) => <span key={d} className={chip}>{d}</span>)}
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
  interfaces: ToolStage,
  security: ScopeStage,
}
