'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft, BookOpen, Check, ChevronDown, Copy, ExternalLink, FileText, GitBranch, Pause, Play, Plus, RefreshCw, RotateCcw, Trash2, Users, Layers, MessageCircleQuestion, Plug,
} from 'lucide-react'

import { iconTone } from './integrations'
import { AgentLogo } from './AgentLogos'
import { AGENTS, useAgent, type AgentName } from './agent-context'

/** Provider logo from the site's integrations set. */
function Logo({ name }: { name: 'github' | 'gitlab' | 'bitbucket' }) {
  const src = `/integrations/${name}.png`
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={`h-3 w-3 object-contain ${iconTone(src)}`} />
}

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Live demo: the product walkthrough (the Supademo linked from the hero),
 * rebuilt screen by screen in the site's macOS look and told as one
 * successful run: connect a repository, let ConFuse keep it in sync, then
 * plug ConFuse into the agent picked in the hero and ask. Chapter copy is the old
 * Connect / Unify / Ask section, verbatim; captions are the walkthrough's
 * own step texts. Screen data (repos, URL, configs) is what the
 * walkthrough shows; the MCP URL is masked.
 *
 * Plays on its own while in view, one beat every 3.4s, and stops at the
 * end. Any click on a chapter, a beat or the controls takes over.
 */

const CHAPTERS = [
  {
    icon: Plug,
    title: 'Connect',
    body: 'Bring your repositories, documentation, conversations, and logs together in minutes — no migration, no busywork.',
  },
  {
    icon: Layers,
    title: 'Unify',
    body: 'ConFuse weaves them into one living context layer that understands how your work fits together and keeps itself current.',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Ask',
    body: 'Get grounded answers with sources — in your browser, or inside the AI agents your team already uses.',
  },
]

type Screen = 'overview' | 'provider' | 'url' | 'config' | 'repos' | 'agents' | 'cc-add' | 'cc-ask' | 'cc-answer'

const BEATS: { ch: number; screen: Screen; caption: string }[] = [
  { ch: 0, screen: 'overview', caption: 'Here is the page to connect repositories.' },
  { ch: 0, screen: 'provider', caption: 'Click on the repository provider.' },
  { ch: 0, screen: 'url', caption: 'Enter URL of repo. Check for permissions before connecting.' },
  { ch: 0, screen: 'config', caption: 'Click “Connect”.' },
  { ch: 1, screen: 'repos', caption: 'Auto-sync: automatically re-sync this repository on a schedule.' },
  { ch: 2, screen: 'agents', caption: 'Use the MCP URL or the JSON schemas to connect to ConFuse.' },
  { ch: 2, screen: 'cc-add', caption: 'Use the JSON schema to connect {agent} to ConFuse.' },
  { ch: 2, screen: 'cc-ask', caption: '{agent} calls ConFuse’s get_context tool.' },
  { ch: 2, screen: 'cc-answer', caption: 'Grounded answers with sources.' },
]

const BEAT_MS = 3400
const CANVAS_W = 760
const CANVAS_H = 432
/** Narrower canvas on phones so the text stays legible once scaled. */
const CANVAS_W_SM = 580

const MCP_URL = 'https://client-connector-•••.onrender.com/api/v1/mcp/sse?userId=••••'
const REPO_URL = 'https://github.com/mvp-2003/Proposal'

/** Types `text` out once the beat starts; full text under reduced motion. */
function Typed({ text, delay = 250, speed = 28 }: { text: string; delay?: number; speed?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(text.length); return }
    setN(0)
    let i = 0
    let iv: number | undefined
    const t = window.setTimeout(() => {
      iv = window.setInterval(() => {
        i += 1
        setN(i)
        if (i >= text.length) window.clearInterval(iv)
      }, speed)
    }, delay)
    return () => { window.clearTimeout(t); window.clearInterval(iv) }
  }, [text, delay, speed])
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="demo-caret" aria-hidden="true" />}
    </>
  )
}

const hl = (on: boolean) => (on ? 'demo-hl' : '')

/* ── App chrome ──────────────────────────────────────────────────────── */

function AppHeader({ tab }: { tab: 'overview' | 'agents' }) {
  return (
    <div className="border-b border-border px-8">
      <div className="flex h-12 items-center justify-between">
        <span className="text-[15px] font-medium tracking-[-0.01em]">ConFuse</span>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground/[0.07] text-[10px] text-muted-foreground">R</span>
      </div>
      <div className="flex gap-5 text-[11.5px]">
        <span className={`pb-2 ${tab === 'overview' ? 'border-b border-foreground text-foreground' : 'text-subtle'}`}>Overview</span>
        <span className={`pb-2 ${tab === 'agents' ? 'border-b border-foreground text-foreground' : 'text-subtle'}`}>Agents Config</span>
      </div>
    </div>
  )
}

const card = 'rounded-[10px] border border-border bg-card shadow-card'
const btnSm = 'inline-flex h-6 items-center justify-center gap-1 rounded-full px-3 text-[10.5px]'
const btnInk = `${btnSm} bg-cta text-cta-foreground`
const btnLine = `${btnSm} border border-foreground/10 text-foreground`

function Overview({ hlRepo, repos }: { hlRepo?: boolean; repos: number }) {
  const quick = [
    { icon: GitBranch, name: 'Repository', action: 'Connect', key: 'repo' },
    { icon: FileText, name: 'Documents', action: 'Add', key: 'docs' },
    { icon: Users, name: 'Connections', action: 'View', key: 'conn' },
    { icon: BookOpen, name: 'Documentation', action: 'View', key: 'doc' },
  ]
  const stats = [
    { label: 'Repositories', value: repos, sub: 'Connected repos' },
    { label: 'Documents', value: 0, sub: 'Indexed documents' },
    { label: 'Context Requests', value: 0, sub: 'Last 24 hours' },
  ]
  return (
    <div className="grid grid-cols-[1.1fr_1fr] gap-4 px-6 pt-5">
      <div>
        <p className="mb-3 text-[13px]">Quick Actions</p>
        <div className="grid grid-cols-2 gap-3">
          {quick.map((q) => (
            <div key={q.key} className={`${card} p-3`}>
              <p className="mb-3 flex items-center gap-2 text-[11.5px]">
                <q.icon className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />{q.name}
              </p>
              <span className={`${q.key === 'repo' ? btnInk : btnLine} w-full ${hl(!!hlRepo && q.key === 'repo')}`}>{q.action}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-[13px]">Overview</p>
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className={`${card} p-3`}>
              <p className="text-[10px] text-subtle">{s.label}</p>
              <p className="mt-1 text-[20px] leading-none tracking-[-0.02em]">{s.value}</p>
              <p className="mt-1.5 text-[9.5px] text-subtle">{s.sub}</p>
            </div>
          ))}
        </div>
        <div className={`${card} mt-3 p-3`}>
          <p className="mb-2 text-[11px]">Connected Sources</p>
          <p className="flex items-center justify-between text-[10.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><GitBranch className="h-3 w-3" aria-hidden="true" />Skyto-inc/dealmate-auth-api</span>
            <span className="rounded-full border border-border px-1.5 text-[9px]">Github</span>
          </p>
        </div>
      </div>
    </div>
  )
}

function RepoRow({ name, fresh, hlSync }: { name: string; fresh?: boolean; hlSync?: boolean }) {
  return (
    <div className={`${card} p-3 ${fresh ? 'demo-row-in' : ''}`}>
      <p className="flex items-center justify-between text-[11.5px]">
        <span>{name}</span>
        <span className="rounded-full border border-border px-1.5 text-[9px] text-subtle">github</span>
      </p>
      <div className="mt-2.5 flex gap-2 text-[10px]">
        <span className={btnLine}><ExternalLink className="h-3 w-3" aria-hidden="true" />View</span>
        <span className={`${btnLine} ${hl(!!hlSync)}`}>
          <RefreshCw className={`h-3 w-3 ${hlSync ? 'demo-spin' : ''}`} aria-hidden="true" />Sync
        </span>
        <span className={`${btnLine} text-[hsl(var(--destructive))]`}><Trash2 className="h-3 w-3" aria-hidden="true" />Delete</span>
      </div>
    </div>
  )
}

function Repos({ withNew, hlConnect }: { withNew?: boolean; hlConnect?: boolean }) {
  return (
    <div>
      <div className="flex h-12 items-center gap-3 border-b border-border px-8 text-[14px]">
        <ArrowLeft className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />
        <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />Repositories
      </div>
      <div className="px-8 pt-5">
        <div className={`${card} p-3`}>
          <p className="text-[10px] text-subtle">Total Repositories</p>
          <p className="mt-1 text-[20px] leading-none tracking-[-0.02em]">{withNew ? 2 : 1}</p>
          <p className="mt-1.5 text-[9.5px] text-subtle">Connected repositories</p>
        </div>
        <div className="mb-3 mt-5 flex items-end justify-between">
          <div>
            <p className="text-[13px]">Connected Repositories</p>
            <p className="text-[10.5px] text-subtle">Connect and manage your code repositories</p>
          </div>
          <span className={`${btnInk} ${hl(!!hlConnect)}`}><Plus className="h-3 w-3" aria-hidden="true" />Connect</span>
        </div>
        <div className="space-y-2.5">
          {withNew && <RepoRow name="mvp-2003/Proposal" fresh hlSync />}
          <RepoRow name="Skyto-inc/dealmate-auth-api" />
        </div>
      </div>
    </div>
  )
}

function ConnectModal({ step }: { step: 'provider' | 'url' | 'config' }) {
  const field = 'flex h-7 items-center rounded-[8px] border border-input bg-background px-2.5 text-[10.5px]'
  return (
    <div className="demo-dim absolute inset-0 flex items-start justify-center bg-foreground/[0.08] pt-5 backdrop-blur-[1.5px]">
      <div className={`${card} demo-pop w-[380px] p-5 shadow-float`}>
        <p className="flex items-center gap-2 text-[13px]"><GitBranch className="h-3.5 w-3.5" aria-hidden="true" />Connect Repository</p>
        <p className="mt-1 text-[10.5px] text-subtle">Connect a GitHub, GitLab, or Bitbucket repository to index and search your code.</p>

        <p className="mb-1.5 mt-4 text-[10.5px]">Repository Provider</p>
        <div className={`${field} justify-between ${hl(step === 'provider')}`}>
          <span className="flex items-center gap-1.5">
            {step === 'provider' ? <span className="text-subtle">Select a repository provider</span> : <><Logo name="github" />GitHub</>}
          </span>
          <ChevronDown className="h-3 w-3 text-subtle" aria-hidden="true" />
        </div>
        {step === 'provider' && (
          <div className={`${card} demo-pop mt-1 p-1 text-[10.5px]`}>
            <p className="demo-pick flex items-center gap-1.5 rounded-[6px] px-2 py-1.5"><Logo name="github" />GitHub</p>
            <p className="flex items-center gap-1.5 px-2 py-1.5 text-subtle"><Logo name="gitlab" />GitLab (Not Connected)</p>
            <p className="flex items-center gap-1.5 px-2 py-1.5 text-subtle"><Logo name="bitbucket" />BitBucket (Not Connected)</p>
          </div>
        )}

        {step !== 'provider' && (
          <>
            <p className="mb-1.5 mt-3 text-[10.5px]">Repository URL</p>
            <div className="flex gap-2">
              <div className={`${field} flex-1 font-mono text-[10px]`}>
                {step === 'url' ? <Typed text={REPO_URL} /> : REPO_URL}
              </div>
              <span className={`${btnLine} h-7 rounded-[8px] ${hl(step === 'url')}`}>
                {step === 'config' ? <><Check className="h-3 w-3" aria-hidden="true" />Check</> : 'Check'}
              </span>
            </div>
          </>
        )}

        {step === 'config' && (
          <div className="stage-in mt-4 border-t border-border pt-3">
            <p className="text-[10.5px]">Configuration Options</p>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="text-[10.5px]">Auto-sync</p>
                <p className="text-[9.5px] text-subtle">Automatically re-sync this repository on a schedule</p>
              </div>
              <span className="demo-switch" aria-hidden="true" />
            </div>
            <p className="mb-1.5 mt-2.5 text-[10.5px]">Default Branch</p>
            <div className={`${field} font-mono text-[10px]`}>main</div>
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <span className={btnLine}>Cancel</span>
          <span className={`${btnInk} ${step === 'config' ? 'demo-hl' : 'opacity-40'}`}>Connect</span>
        </div>
      </div>
    </div>
  )
}

function Agents() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setCopied(true), 1100)
    return () => window.clearTimeout(t)
  }, [])
  const configs = [
    { name: 'Native (type: http)', body: '"url": "https://…",\n      "type": "http"' },
    { name: 'Native (type: sse)', body: '"url": "https://…",\n      "type": "sse"' },
    { name: 'Stdio Proxy (CLI)', body: '"command": "npx",\n      "args": ["-y", "mcp-re…' },
  ]
  return (
    <div className="px-8 pt-5 text-center">
      <p className="text-[17px] tracking-[-0.02em]">Connect Your AI Agent</p>
      <p className="mx-auto mt-1.5 max-w-[460px] text-[10.5px] leading-relaxed text-subtle">
        ConFuse provides a remote Model Context Protocol (MCP) server. Provide the URL below to your AI agent or IDE (like Cursor or Windsurf) to connect.
      </p>
      <div className={`${card} mx-auto mt-4 max-w-[560px] text-left`}>
        <div className="flex items-center justify-between border-b border-border px-3 py-2 text-[10px] text-subtle">
          <span>Your Secure Connection URL</span>
          <span className={`${btnLine} h-5 px-2 ${copied ? 'text-[hsl(142_60%_36%)]' : 'demo-hl'}`}>
            {copied ? <><Check className="h-3 w-3" aria-hidden="true" />Copied</> : <><Copy className="h-3 w-3" aria-hidden="true" />Copy</>}
          </span>
        </div>
        <p className="truncate px-3 py-2.5 font-mono text-[10px]">{MCP_URL}</p>
      </div>
      <div className="mx-auto mt-3 grid max-w-[560px] grid-cols-3 gap-2.5 text-left">
        {configs.map((c) => (
          <div key={c.name} className={`${card} p-2.5`}>
            <p className="mb-1.5 text-[10px]">{c.name}</p>
            <pre className="overflow-hidden whitespace-pre font-mono text-[8.5px] leading-[1.5] text-muted-foreground">
{`{
  "mcpServers": {
    "ConFuse": {
      ${c.body}
    }
  }
}`}
            </pre>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── The picked agent (from the hero) ──────────────────────────────── */

/**
 * Where each agent reads its MCP servers, and the entry for ConFuse. The
 * bodies are the walkthrough's own JSON schemas (Native sse / Stdio Proxy);
 * file names and the Windsurf key are those agents' documented config.
 */
const AGENT_SETUP: Record<AgentName, { file: string; json: string }> = {
  Cursor: {
    file: '~/.cursor/mcp.json',
    json: `{\n  "mcpServers": {\n    "ConFuse": {\n      "url": "${MCP_URL}",\n      "type": "sse"\n    }\n  }\n}`,
  },
  Windsurf: {
    file: '~/.codeium/windsurf/mcp_config.json',
    json: `{\n  "mcpServers": {\n    "ConFuse": {\n      "serverUrl": "${MCP_URL}"\n    }\n  }\n}`,
  },
  'Claude Desktop': {
    file: 'claude_desktop_config.json',
    json: `{\n  "mcpServers": {\n    "ConFuse": {\n      "command": "npx",\n      "args": ["-y", "mcp-remote", "${MCP_URL}"]\n    }\n  }\n}`,
  },
}

const QUESTION = 'How does authentication work in dealmate-auth-api?'

function AgentConfig({ agent }: { agent: AgentName }) {
  const setup = AGENT_SETUP[agent]
  return (
    <div className="h-full bg-card">
      <div className="flex h-9 items-center gap-2 border-b border-border px-5 font-mono text-[10.5px] text-subtle">
        <FileText className="h-3 w-3" aria-hidden="true" />{setup.file}
      </div>
      <pre className="whitespace-pre-wrap break-all px-6 py-5 font-mono text-[11.5px] leading-[1.75] text-foreground">
        <Typed text={setup.json} speed={9} />
      </pre>
    </div>
  )
}

function AgentChat({ agent, answered }: { agent: AgentName; answered: boolean }) {
  return (
    <div className="flex h-full flex-col bg-card px-8 py-6 text-[12px]">
      <div className="ml-auto max-w-[80%] rounded-[12px] bg-foreground/[0.06] px-3.5 py-2.5">
        {answered ? QUESTION : <Typed text={QUESTION} />}
      </div>

      <div className={`mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1 font-mono text-[10.5px] ${answered ? '' : 'demo-late'}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-foreground" aria-hidden="true" />
        ConFuse · get_context
        <span className="text-subtle">chunks · entities · relationships</span>
      </div>

      {answered && (
        <div className="stage-in mt-4 flex gap-3">
          <AgentLogo name={agent} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
          <div className="min-w-0 flex-1">
            <div className="space-y-2" aria-hidden="true">
              {[92, 78, 85, 54].map((w, i) => (
                <span key={i} className="demo-skel block h-[7px] rounded-full bg-foreground/[0.08]" style={{ width: `${w}%`, ['--d' as string]: `${i * 90}ms` }} />
              ))}
            </div>
            <p className="mt-4 text-[11px] text-subtle">
              Sources <span className="ml-1 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-foreground">Skyto-inc/dealmate-auth-api</span>
            </p>
          </div>
        </div>
      )}

      <div className="mt-auto flex h-9 items-center rounded-[10px] border border-border px-3 text-[11px] text-subtle">
        Ask {agent}…
      </div>
    </div>
  )
}

/* ── Player ──────────────────────────────────────────────────────────── */

function Canvas({ screen, agent }: { screen: Screen; agent: AgentName }) {
  if (screen === 'cc-add') return <AgentConfig agent={agent} />
  if (screen === 'cc-ask' || screen === 'cc-answer') return <AgentChat agent={agent} answered={screen === 'cc-answer'} />
  if (screen === 'agents') return <><AppHeader tab="agents" /><Agents /></>
  if (screen === 'overview') return <><AppHeader tab="overview" /><Overview hlRepo repos={1} /></>
  if (screen === 'repos') return <Repos withNew />
  return (
    <div className="relative h-full">
      <Repos />
      <ConnectModal step={screen as 'provider' | 'url' | 'config'} />
    </div>
  )
}

export function LiveDemo() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [beat, setBeat] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [inView, setInView] = useState(false)
  const [scale, setScale] = useState(1)
  const [canvasW, setCanvasW] = useState(CANVAS_W)

  // Plays only while on screen (unlike Reveal, keeps observing).
  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false)
  }, [])

  // Fixed-size canvas scaled to the window width, so phones see the same screen.
  useIso(() => {
    const el = stage.current
    if (!el) return
    const fit = () => {
      const w = el.clientWidth < 640 ? CANVAS_W_SM : CANVAS_W
      setCanvasW(w)
      setScale(el.clientWidth / w)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const last = BEATS.length - 1
  useEffect(() => {
    if (!playing || !inView) return
    if (beat >= last) { const t = window.setTimeout(() => setPlaying(false), BEAT_MS); return () => window.clearTimeout(t) }
    const t = window.setTimeout(() => setBeat((b) => b + 1), BEAT_MS)
    return () => window.clearTimeout(t)
  }, [beat, playing, inView, last])

  const go = useCallback((b: number) => { setPlaying(false); setBeat(Math.max(0, Math.min(last, b))) }, [last])
  const current = BEATS[beat]
  const { selected, focus, setFocus } = useAgent()
  const agent = AGENTS[focus]
  const terminal = current.screen.startsWith('cc-')
  const ended = !playing && beat === last

  return (
    <div ref={root} className="grid gap-6 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-10">
      {/* chapters: the old Connect / Unify / Ask copy */}
      <ol className="grid grid-cols-3 gap-1.5 lg:flex lg:flex-col lg:gap-1" role="tablist" aria-label="Live demo chapters">
        {CHAPTERS.map((c, i) => {
          const first = BEATS.findIndex((b) => b.ch === i)
          const on = current.ch === i
          return (
            <li key={c.title} className="min-w-0">
              <button
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => go(first)}
                className="side-item group w-full rounded-[12px] px-3 py-2.5 text-left lg:px-4 lg:py-3.5"
                data-on={on}
              >
                <span className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-subtle">0{i + 1}</span>
                  <span className="text-[15px] text-foreground">{c.title}</span>
                </span>
                <span className={`mt-1.5 hidden text-[13.5px] leading-relaxed lg:block ${on ? 'text-muted-foreground' : 'text-subtle'}`}>{c.body}</span>
              </button>
            </li>
          )
        })}
      </ol>

      {/* window */}
      <div className="frame overflow-hidden">
        <div className="window-bar bg-card/70">
          <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="flex-1 text-center text-[13px] text-muted-foreground">
            {terminal && selected.length > 1 ? (
              // several agents added in the hero: switch between them here
              <span className="inline-flex items-center gap-1" role="tablist" aria-label="Your agents">
                {selected.map((i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === focus}
                    onClick={() => setFocus(i)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 transition-colors ${i === focus ? 'bg-foreground/[0.06] text-foreground' : 'hover:text-foreground'}`}
                  >
                    <AgentLogo name={AGENTS[i]} className="h-3.5 w-3.5" />{AGENTS[i]}
                  </button>
                ))}
              </span>
            ) : terminal ? <span className="inline-flex items-center gap-1.5"><AgentLogo name={agent} className="h-3.5 w-3.5 text-foreground" />{agent}</span> : 'ConFuse'}
          </span>
          <span className="hidden font-mono text-xs text-subtle sm:inline">{beat + 1} / {BEATS.length}</span>
        </div>

        <div ref={stage} className="relative overflow-hidden bg-background" style={{ height: CANVAS_H * scale }}>
          <div
            key={`${beat}-${agent}`}
            className="demo-screen absolute left-0 top-0 origin-top-left"
            style={{ width: canvasW, height: CANVAS_H, transform: `scale(${scale})` }}
          >
            <Canvas screen={current.screen} agent={agent} />
          </div>
        </div>

        {/* caption + controls */}
        <div className="border-t border-border bg-card/70 px-4 py-3">
          <div className="mb-3 flex gap-1" aria-hidden="true">
            {BEATS.map((b, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onClick={() => go(i)}
                className="group h-3 flex-1 py-1"
              >
                <span className="block h-[3px] overflow-hidden rounded-full bg-foreground/10">
                  <span
                    key={`${i}-${beat}-${playing}`}
                    className={`block h-full rounded-full bg-foreground/70 ${i === beat && playing && inView ? 'demo-fill' : ''}`}
                    style={{ width: i < beat || (i === beat && !(playing && inView)) ? '100%' : i === beat ? undefined : '0%', ['--dur' as string]: `${BEAT_MS}ms` }}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <p className="min-w-0 flex-1 text-[14px] text-foreground" aria-live="polite">
              <span key={beat} className="stage-in inline-block">{current.caption.replace('{agent}', agent)}</span>
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={() => go(beat - 1)} disabled={beat === 0} className="demo-ctl" aria-label="Previous step">
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (ended) { setBeat(0); setPlaying(true) } else setPlaying((p) => !p)
                }}
                className="demo-ctl"
                aria-label={ended ? 'Replay' : playing ? 'Pause' : 'Play'}
              >
                {ended ? <RotateCcw className="h-3.5 w-3.5" /> : playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button type="button" onClick={() => go(beat + 1)} disabled={beat === last} className="demo-ctl" aria-label="Next step">
                <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
