'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_ANCHORS, BRAIN_ROUTES } from './brain-routes'
import { SOURCE_CATEGORIES, iconTone } from './integrations'
import { useInView } from './Reveal'
import { ArrowDown, ArrowUp, Check, FilePen, Play, Plus, RotateCcw } from 'lucide-react'
import { AgentLogo } from './AgentLogos'
import { AGENTS, ANSWER, CONCLUSION, EDIT, FOLLOW_UP, INTRO, PLAN, QUESTION, useAgent } from './agent-context'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Tentacle taper: [share of the path next to the brain, stroke width]. */
const TAPER: [number, number][] = [[0.45, 1.8], [0.22, 2.5], [0.09, 3.3]]

const IN_STEP = 0.12
const OUT_START = 0.75

/** rev: the same curve drawn the other way, for balls going back. */
type Line = { d: string; rev: string; delay: number; a: [number, number]; b: [number, number] }

/** The question's trip (agent -> brain -> every source), ms. */
const REQ_MS = 700
/** One answer ball's whole trip (source -> brain -> agent), ms. */
const TRIP_MS = 1100
/** Share of the trip spent on the source tentacle: that line stays lit this long. */
const SRC_SHARE = 0.38
/** On send, sources fire one after another, this far apart (ms). */
const SEND_STAGGER = 120
/** How long a source card shows the item it picked before its ball leaves (ms). */
const PICK_MS = 200
/** The reply streams the way Claude's does: a word at a time at its usual reading pace, once the tool call is back. */
const STREAM_TICK = 95
const tokens = (t: string) => t.match(/\S+\s*/g) ?? []
/**
 * The agent's turn, in order: intro, one cited line per source, plan, a second
 * ConFuse call (one step), its answer, the edit (one step), conclusion.
 */
const SEGMENTS = [tokens(INTRO), ...ANSWER.map((l) => tokens(l.text)), tokens(PLAN), ['call'], tokens(FOLLOW_UP.text), ['edit'], tokens(CONCLUSION)]
const LINE0 = 1
const PLAN_SEG = LINE0 + ANSWER.length
const CALL_SEG = PLAN_SEG + 1
const FOLLOW_SEG = CALL_SEG + 1
const EDIT_SEG = FOLLOW_SEG + 1
const END_SEG = EDIT_SEG + 1
/** token offset where each segment starts, then the total */
const OFFSETS = SEGMENTS.reduce<number[]>((acc, t) => [...acc, acc[acc.length - 1] + t.length], [0])
const seg = (typed: number, i: number) => SEGMENTS[i].slice(0, Math.max(0, typed - OFFSETS[i])).join('')
const done = (typed: number, i: number) => typed >= OFFSETS[i + 1]
const TOTAL_TOKENS = OFFSETS[OFFSETS.length - 1]

/**
 * Product scene, played by the visitor and read from their side: agents on
 * the left (what the user talks to), ConFuse in the middle, sources on the
 * right. Cursor starts connected with its mini chat open and the
 * walkthrough's question ready; others can be added. Pressing Send fires the
 * flow: the question leaves the agent, runs through the brain's strokes and
 * out to every source; then each source answers in turn and its context
 * travels back through the brain to the agent, which shows ConFuse's
 * get_context call and the answer with its source. Nothing moves until then.
 * A source line is ink only while it sends, then eases back to the resting grey.
 * State changes use ratel's measured timing (stroke .3s, cubic-bezier(.4,0,.2,1)).
 * Paths are measured from the DOM: left-to-right on desktop, top-to-bottom on
 * phones.
 */
export function ContextFlow() {
  const [viewRef, visible] = useInView<HTMLDivElement>()
  const box = useRef<HTMLDivElement>(null)
  const core = useRef<HTMLDivElement>(null)
  const coreWrap = useRef<HTMLDivElement>(null)
  const srcRefs = useRef<(HTMLDivElement | null)[]>([])
  const agentRefs = useRef<(HTMLDivElement | null)[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [trips, setTrips] = useState<Record<string, string>>({})
  const [size, setSize] = useState({ w: 0, h: 0 })
  const { selected, toggle, focus, setFocus } = useAgent()
  const [active, setActive] = useState<boolean[]>(() => SOURCE_CATEGORIES.map(() => false))
  const [pulses, setPulses] = useState<{ id: string; d: string; dur: number }[]>([])
  // the mini chat: idle (prompt ready) -> sent (balls flying, get_context) -> answered
  const [phase, setPhase] = useState<'idle' | 'sent' | 'called' | 'answered'>('idle')
  // a play screen over the demo until the visitor starts it: says it's interactive, and Play runs the first question
  const [cover, setCover] = useState<'on' | 'leaving' | 'off'>('on')
  // look of the play screen, under review: glass, capsule or hud (`?cover=x` previews another)
  const [coverLook, setCoverLook] = useState<'glass' | 'capsule' | 'hud'>('glass')
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('cover')
    if (q === 'glass' || q === 'capsule' || q === 'hud') setCoverLook(q)
  }, [])
  /** bumps each time the hint should pulse */
  const [nudge, setNudge] = useState(0)
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  /**
   * Soft gate: on desktop, the first time the visitor scrolls past the demo
   * without pressing Send, the page holds for a moment and the hint pulses.
   * Scrolling on lets them through; it never holds again, and never on touch
   * or with reduced motion.
   */
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let state: 'armed' | 'holding' | 'done' = 'armed'
    let timer = 0
    const onWheel = (e: WheelEvent) => {
      if (state === 'done' || e.deltaY <= 0 || phaseRef.current !== 'idle') return
      const el = document.getElementById('live-demo')
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.top > 180 || r.bottom < 0) return
      e.preventDefault()
      if (state === 'armed') {
        state = 'holding'
        setNudge((n) => n + 1)
        timer = window.setTimeout(() => { state = 'done' }, 2800)
      }
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => { window.removeEventListener('wheel', onWheel); window.clearTimeout(timer) }
  }, [])
  /** how many sources have answered: each one adds its cited line to the reply */
  const [got, setGot] = useState(0)
  /** how many reply tokens have streamed in */
  const [typed, setTyped] = useState(0)
  /** sources whose cited item has been picked out (the card lights, then its ball leaves) */
  const [picked, setPicked] = useState<boolean[]>(() => SOURCE_CATEGORIES.map(() => false))
  const timers = useRef<number[]>([])
  /** the chat body follows the stream, like an agent panel does */
  const chatBody = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = chatBody.current; if (el) el.scrollTop = el.scrollHeight }, [typed])
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = [] }
  const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  // a new agent in focus (or none) starts a fresh chat; nothing flows on its own
  useEffect(() => {
    clear()
    setPulses([])
    setActive(SOURCE_CATEGORIES.map(() => false))
    setPhase('idle')
    setGot(0)
    setTyped(0)
    setPicked(SOURCE_CATEGORIES.map(() => false))
  }, [focus, selected.length])
  useEffect(() => clear, [])

  const tripsRef = useRef(trips)
  tripsRef.current = trips
  const ball = (id: string, key: string, dur: number, delay: number) =>
    at(delay, () => {
      setPulses((p) => [...p, { id, d: tripsRef.current[key], dur }])
      at(dur + 50, () => setPulses((p) => p.filter((x) => x.id !== id)))
    })

  /**
   * Send: the question leaves the agent in focus, runs through the brain and
   * out to every source; then each source answers, one after another, and its
   * context travels back through the brain to the agent.
   */
  const send = () => {
    clear()
    setPulses([])
    setGot(0)
    setTyped(0)
    setPicked(SOURCE_CATEGORIES.map(() => false))
    setPhase('sent')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      at(300, () => { setGot(SOURCE_CATEGORIES.length); setTyped(TOTAL_TOKENS); setPhase('answered') })
      return
    }
    const a = focus
    SOURCE_CATEGORIES.forEach((_, si) => {
      ball(`q${si}`, `req-${a}-${si}`, REQ_MS, 0)
      // the question reaches the source; the card lights and the cited item is
      // picked out first, then the answer ball leaves
      const back = REQ_MS + PICK_MS + SEND_STAGGER * si
      at(back - PICK_MS, () => {
        setPicked((v) => v.map((x, j) => (j === si ? true : x)))
        setActive((v) => v.map((x, j) => (j === si ? true : x)))
      })
      at(back + TRIP_MS * SRC_SHARE, () => setActive((v) => v.map((x, j) => (j === si ? false : x))))
      ball(`r${si}`, `res-${si}-${a}`, TRIP_MS, back)
      at(back + TRIP_MS, () => setGot(si + 1))
    })
    at(REQ_MS * 0.45, () => setPhase('called'))
    // every source is back: the reply streams in, one or two words per tick
    const back = REQ_MS + PICK_MS + SEND_STAGGER * (SOURCE_CATEGORIES.length - 1) + TRIP_MS + 150
    let n = 0, t = back
    const ALL = SEGMENTS.flat()
    while (n < TOTAL_TOKENS) {
      const editNext = n === OFFSETS[EDIT_SEG]
      const callNext = n === OFFSETS[CALL_SEG]
      n = Math.min(TOTAL_TOKENS, editNext || callNext ? n + 1 : n + (n % 5 === 2 ? 2 : 1))
      const k = n
      // the edit is a step, not words: the agent works on the file for a moment
      if (editNext) t += 900
      at(t, () => setTyped(k))
      if (callNext) {
        // mid-task the agent asks ConFuse again: one trip to the source that knows, and back
        const si = FOLLOW_UP.source
        ball('q2', `req-${a}-${si}`, REQ_MS, t)
        at(t + REQ_MS, () => { setActive((v) => v.map((x, j) => (j === si ? true : x))) })
        ball('r2', `res-${si}-${a}`, TRIP_MS, t + REQ_MS + PICK_MS)
        at(t + REQ_MS + PICK_MS + TRIP_MS * SRC_SHARE, () => setActive((v) => v.map((x, j) => (j === si ? false : x))))
        t += REQ_MS + PICK_MS + TRIP_MS + 250
        continue
      }
      // Claude's pace: steady words, a short breath after each sentence or line
      t += STREAM_TICK + (k % 3 === 0 ? 30 : 0) + (editNext || /[.;:]\s*$/.test(ALL[k - 1] ?? '') ? 220 : 0)
      if (OFFSETS.includes(k)) t += 90
    }
    at(t, () => setPhase('answered'))
  }

  useIso(() => {
    const measure = () => {
      const b = box.current, c = core.current
      if (!b || !c) return
      const br = b.getBoundingClientRect()
      const cr = c.getBoundingClientRect()
      const wr = coreWrap.current?.getBoundingClientRect() ?? cr
      const vertical = window.innerWidth < 768 // same breakpoint as the md: grid
      const cx = cr.left - br.left + cr.width / 2
      const cy = cr.top - br.top + cr.height / 2
      // Tentacles attach to real ink points on the brain's outer edge, and
      // the travelling balls run through the drawing along BRAIN_ROUTES.
      const markEl = c.querySelector('svg')
      const mark = markEl?.getBoundingClientRect() ?? cr
      const [vbX, vbY, vbW] = LOGO_VIEWBOX.split(' ').map(Number)
      const k = mark.width / vbW
      const toBox = ([x, y]: readonly [number, number] | [number, number]): [number, number] =>
        [mark.left - br.left + (x - vbX) * k, mark.top - br.top + (y - vbY) * k]
      const inA = BRAIN_ANCHORS.L.map(toBox)
      const outA = BRAIN_ANCHORS.R.map(toBox)
      // Bezier curves converging on ConFuse, as in ratel.sh's "From real runs
      // to better agents" diagram (measured): quiet base, one active route.
      const line = (x1: number, y1: number, x2: number, y2: number, delay: number): Line => {
        const [c1, c2] = vertical
          ? [[x1, (y1 + y2) / 2], [x2, (y1 + y2) / 2]]
          : [[(x1 + x2) / 2, y1], [(x1 + x2) / 2, y2]]
        return {
          d: `M${x1},${y1} C${c1} ${c2} ${x2},${y2}`,
          rev: `M${x2},${y2} C${c2} ${c1} ${x1},${y1}`,
          delay, a: [x1, y1], b: [x2, y2],
        }
      }
      const next: Line[] = []
      const srcEls = srcRefs.current.filter(Boolean) as HTMLDivElement[]
      const agentEls = agentRefs.current.filter(Boolean) as HTMLDivElement[]
      // Agents sit on the left (the side the user talks to), sources on the right.
      // Source lines run card -> brain's right edge; agent lines run brain's
      // left edge -> card, ending in an arrow into the agent.
      // 4 sources on 3 right anchors: the middle two share the centre one, so both sides mirror
      const srcAnchor = (i: number) => outA[[0, 1, 1, 2][i] ?? outA.length - 1]
      const agentAnchor = (i: number) => inA[Math.min(i, inA.length - 1)]
      // on phones the sources sit in a 2x2 grid: every line ends at the grid's
      // top edge (above its column) so none runs behind the first row
      const srcTop = Math.min(...srcEls.map((el) => el.getBoundingClientRect().top)) - br.top
      srcEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push(line(
          vertical ? r.left - br.left + r.width / 2 : r.left - br.left,
          vertical ? srcTop : r.top - br.top + r.height / 2,
          ...srcAnchor(i),
          OUT_START + i * IN_STEP,
        ))
      })
      agentEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push(line(
          ...agentAnchor(i),
          vertical ? r.left - br.left + r.width / 2 : r.right - br.left,
          vertical ? r.bottom - br.top : r.top - br.top + r.height / 2,
          i * IN_STEP,
        ))
      })
      // Whole journeys through the brain's strokes. BRAIN_ROUTES run from a
      // left anchor (agent side) to a right anchor (source side).
      //   req-a-s: the question, agent -> brain -> source
      //   res-s-a: the context, source -> brain -> agent
      const nS = srcEls.length
      const trips: Record<string, string> = {}
      const pts = (ps: readonly (readonly [number, number])[]) =>
        ps.map(toBox).map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
      for (let si = 0; si < nS; si++) {
        for (let ai = 0; ai < agentEls.length; ai++) {
          const route = BRAIN_ROUTES[`${Math.min(ai, inA.length - 1)}-${[0, 1, 1, 2][si] ?? outA.length - 1}`] ?? []
          const ag = next[nS + ai], src = next[si]
          trips[`req-${ai}-${si}`] = `${ag.rev} ${pts(route)} ${src.rev.replace(/^M/, 'L')}`
          trips[`res-${si}-${ai}`] = `${src.d} ${pts([...route].reverse())} ${ag.d.replace(/^M/, 'L')}`
        }
      }
      setSize({ w: br.width, h: br.height })
      setLines(next)
      setTrips(trips)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const nSrc = SOURCE_CATEGORIES.length
  const lineLit = (i: number) => (i < nSrc ? active[i] : selected.includes(i - nSrc))

  const card = 'cf-card rounded-[10px] border bg-card text-left shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <>
    {/* the demo window sits on a desktop: a brand wallpaper and a menu bar, cut at the window's bottom edge */}
    <div className="demo-desk relative px-3 pt-9 sm:px-6 sm:pt-11 lg:px-10 lg:pt-14">
    <div data-zoom-fade aria-hidden="true" className="demo-wall pointer-events-none absolute inset-0 overflow-hidden rounded-t-[22px] md:rounded-t-[28px]">
      <div className="demo-menubar absolute inset-x-0 top-0 h-6" />
    </div>
    <div ref={viewRef} id="live-demo" data-visible={visible} className="frame relative scroll-mt-28 overflow-hidden">
      {/* macOS-style title bar */}
      <div className="window-bar relative bg-card/70" data-zoom-fade>
        <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
        <span className="pointer-events-none absolute inset-x-0 text-center text-[13px] text-muted-foreground">Interactive demo</span>
      </div>

      {cover !== 'off' && (
        <button
          type="button"
          data-zoom-fade
          data-state={cover}
          data-look={coverLook}
          onClick={() => { setCover('leaving'); window.setTimeout(() => { setCover('off'); send() }, 320) }}
          className="demo-cover group absolute inset-x-0 bottom-0 top-11 z-30 flex items-center justify-center"
          aria-label="Play the interactive demo"
        >
          {coverLook === 'capsule' ? (
            <span className="cover-capsule inline-flex h-11 items-center gap-2.5 rounded-full pl-4 pr-5 text-[14px] font-medium">
              <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
              Interactive Demo
            </span>
          ) : (
            <span className="cover-panel flex flex-col items-center gap-3">
              <span className="cover-play flex h-16 w-16 items-center justify-center rounded-full">
                <Play className="ml-1 h-6 w-6" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="cover-label text-[13px] font-medium">Interactive Demo</span>
            </span>
          )}
        </button>
      )}

      <div className="grid gap-8 p-5 sm:p-6 xl:grid-cols-[minmax(0,370px)_minmax(0,1fr)] xl:items-center xl:gap-10">
        {/* The chat in the agent in focus: the user's side, and the proof the agent used ConFuse.
            Beside the diagram on wide screens (fixed height, so nothing jumps), under it otherwise. */}
        {selected.length > 0 && (
        <div data-zoom-fade data-app={AGENTS[focus].split(' ')[0].toLowerCase()} className="cf-chat stage-in order-2 flex flex-col overflow-hidden rounded-[12px] border border-border bg-card shadow-card xl:order-1 xl:h-[480px]">
          <div className="cf-chat-head flex items-center gap-1 border-b border-border px-2.5 py-2 text-[12px] text-muted-foreground">
            {selected.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setFocus(i)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 transition-colors ${i === focus ? 'bg-foreground/[0.06] text-foreground' : 'hover:text-foreground'}`}
              >
                <AgentLogo name={AGENTS[i]} className="h-3.5 w-3.5" />{AGENTS[i]}
              </button>
            ))}
          </div>

          <div ref={chatBody} className="cf-chat-body flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3 text-[12.5px] leading-snug">
            {phase === 'idle' ? (
              // empty state: who is connected, and to what
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
                <AgentLogo name={AGENTS[focus]} className="h-7 w-7 text-foreground" />
                <p className="font-medium">{AGENTS[focus]} · connected to ConFuse over MCP</p>
                <p className="flex justify-center gap-1.5 text-subtle">
                  {SOURCE_CATEGORIES.map((c) => (
                    <span key={c.id} title={c.name} className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border">
                      <c.icon className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{c.name}</span>
                    </span>
                  ))}
                </p>
              </div>
            ) : (
              <>
                <div className="cf-bubble stage-in ml-auto w-fit max-w-[92%] rounded-[10px] px-3 py-2">{QUESTION}</div>
                {/* the tool call in one line: a small icon per source, ticked as each answers */}
                <div className="stage-in flex items-center gap-2 rounded-[12px] border border-border px-3 py-2 font-mono text-[11px]">
                  <LogoMark className={`h-[13px] w-auto text-foreground ${phase === 'answered' ? '' : 'animate-pulse opacity-60'}`} />
                  <span className="text-foreground">ConFuse · get_context</span>
                  <span className="ml-auto flex items-center gap-2.5">
                    {SOURCE_CATEGORIES.map((c, i) => (
                      <span key={c.id} title={c.name} className={`relative inline-flex transition-colors duration-300 ${i < got ? 'text-foreground' : 'text-subtle/50'}`}>
                        <c.icon className="h-3 w-3" aria-hidden="true" />
                        <span
                          className={`absolute -bottom-[3px] -right-[5px] inline-flex h-[8px] w-[8px] items-center justify-center rounded-full bg-foreground text-background ring-[1.5px] ring-card transition-[opacity,transform] duration-300 ${i < got ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
                          aria-hidden="true"
                        >
                          <Check className="h-[6px] w-[6px]" strokeWidth={4} />
                        </span>
                      </span>
                    ))}
                    <span className="sr-only">{got} of {ANSWER.length} sources answered</span>
                  </span>
                </div>
                {/* the reply, built as each source answers, every line cited */}
                <div className="flex gap-2.5">
                  <AgentLogo name={AGENTS[focus]} className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {typed === 0 && <p className="text-subtle">Reading your sources through ConFuse…</p>}
                    {typed > 0 && <p className="text-muted-foreground">{seg(typed, 0)}</p>}
                    {ANSWER.map((l, i) => {
                      const k = LINE0 + i
                      if (typed <= OFFSETS[k]) return null
                      const C = SOURCE_CATEGORIES[i].icon
                      return (
                        <p key={i}>
                          {seg(typed, k)}
                          {done(typed, k) && (
                            <span className="stage-in ml-1 inline-flex translate-y-[-1px] items-center gap-1 whitespace-nowrap rounded-md border border-border px-1.5 align-middle font-mono text-[10px] text-muted-foreground">
                              <C className="h-2.5 w-2.5" aria-hidden="true" />{l.cite}
                            </span>
                          )}
                        </p>
                      )
                    })}
                    {typed > OFFSETS[PLAN_SEG] && <p className="pt-0.5">{seg(typed, PLAN_SEG)}</p>}
                    {typed > OFFSETS[CALL_SEG] && (
                      // the second call: what the agent still needed, and the one source that answered
                      <div className="stage-in flex items-center gap-2 rounded-[10px] border border-border px-3 py-1.5 font-mono text-[11px]">
                        <LogoMark className={`h-[13px] w-auto shrink-0 text-foreground ${typed > OFFSETS[FOLLOW_SEG] ? '' : 'animate-pulse opacity-60'}`} />
                        <span className="shrink-0 text-foreground">get_context</span>
                        <span className="min-w-0 truncate text-subtle">“{FOLLOW_UP.query}”</span>
                        {(() => { const C = SOURCE_CATEGORIES[FOLLOW_UP.source].icon; const ok = typed > OFFSETS[FOLLOW_SEG]; return (
                          <span className={`relative ml-auto inline-flex shrink-0 transition-colors duration-300 ${ok ? 'text-foreground' : 'text-subtle/50'}`}>
                            <C className="h-3 w-3" aria-hidden="true" />
                            <span className={`absolute -bottom-[3px] -right-[5px] inline-flex h-[8px] w-[8px] items-center justify-center rounded-full bg-foreground text-background ring-[1.5px] ring-card transition-[opacity,transform] duration-300 ${ok ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} aria-hidden="true">
                              <Check className="h-[6px] w-[6px]" strokeWidth={4} />
                            </span>
                          </span>
                        ) })()}
                      </div>
                    )}
                    {typed > OFFSETS[FOLLOW_SEG] && (
                      <p>
                        {seg(typed, FOLLOW_SEG)}
                        {done(typed, FOLLOW_SEG) && (() => { const C = SOURCE_CATEGORIES[FOLLOW_UP.source].icon; return (
                          <span className="stage-in ml-1 inline-flex translate-y-[-1px] items-center gap-1 whitespace-nowrap rounded-md border border-border px-1.5 align-middle font-mono text-[10px] text-muted-foreground">
                            <C className="h-2.5 w-2.5" aria-hidden="true" />{FOLLOW_UP.cite}
                          </span>
                        ) })()}
                      </p>
                    )}
                    {typed > OFFSETS[EDIT_SEG] && (
                      // the edit, as the IDE shows it: file, what changed, lines added and removed
                      <div className="stage-in rounded-[8px] border border-border px-2.5 py-1.5 font-mono text-[11px]">
                        <div className="flex items-center gap-2">
                          <FilePen className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <span className="min-w-0 truncate text-foreground">{EDIT.file}</span>
                          <span className="ml-auto shrink-0"><span className="text-[hsl(142_60%_38%)] dark:text-[hsl(142_55%_55%)]">+{EDIT.add}</span> <span className="text-[hsl(0_65%_50%)] dark:text-[hsl(0_70%_65%)]">−{EDIT.del}</span></span>
                        </div>
                        <div className="mt-0.5 pl-5 text-subtle">{EDIT.what}</div>
                      </div>
                    )}
                    {typed > OFFSETS[END_SEG] && <p className="pt-0.5 font-medium">{seg(typed, END_SEG)}</p>}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="px-3.5 pb-3.5">
            <div className="cf-input flex items-center gap-2 rounded-[10px] border border-border py-1 pl-3 pr-1 text-[12.5px]">
              <span className={`min-w-0 flex-1 truncate ${phase === 'idle' ? 'text-foreground' : 'text-subtle'}`}>
                {phase === 'idle' ? QUESTION : `Ask ${AGENTS[focus]}…`}
              </span>
              {phase === 'answered' ? (
                <button type="button" onClick={send} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[12px] text-muted-foreground hover:text-foreground">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Ask again
                </button>
              ) : (
                <span className="relative inline-flex">
                  {/* the visitor hasn't tried it yet: a hint over Send (it pulses once if they scroll past) */}
                  {phase === 'idle' && selected.length > 0 && (
                    <span role="note" data-nudge={nudge} className="cf-hint pointer-events-none absolute bottom-[calc(100%+10px)] right-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] font-medium">
                      Press Send to see ConFuse at work
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={send}
                    disabled={phase !== 'idle' || !selected.length}
                    data-hint={phase === 'idle' && selected.length > 0}
                    className="cf-send inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-opacity disabled:opacity-30"
                  >
                    Send <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
        )}

      <div ref={box} className="relative order-1 grid grid-cols-1 items-center gap-12 md:grid-cols-[1fr_auto_1fr] md:gap-8 xl:order-2">
        <svg
          data-zoom-fade
          className="pointer-events-none absolute inset-0 h-full w-full"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
          aria-hidden="true"
        >
          {/* ratel.sh arrowhead: open chevron, round caps, takes the line's colour */}
          <defs>
            <marker id="cf-arrow" viewBox="-8 -8 12 16" refX="0" refY="0" markerWidth="12" markerHeight="16" markerUnits="userSpaceOnUse" orient="auto">
              <path d="M-6 -5.5L0.5 0L-6 5.5" fill="none" stroke="context-stroke" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>
          {lines.map((l, i) => (
            <g key={i}>
              <path
                d={l.d}
                pathLength={100}
                fill="none"
                className="beam-base cf-line"
                markerEnd={i >= nSrc ? 'url(#cf-arrow)' : undefined}
                data-lit={lineLit(i)}
                style={{ ['--d' as string]: `${i * 0.05}s` }}
              />
              {/* taper: thicker where the tentacle meets the brain */}
              {TAPER.map(([len, w]) => (
                <path
                  key={len}
                  d={l.d}
                  pathLength={1}
                  fill="none"
                  strokeWidth={w}
                  strokeLinecap="round"
                  strokeDasharray={`${len} 2`}
                  strokeDashoffset={i < nSrc ? -(1 - len) : 0}
                  className="cf-line cf-taper"
                  data-lit={lineLit(i)}
                />
              ))}
            </g>
          ))}
        </svg>

        {/* the user's side: their agents, facing the brain */}
        <div data-zoom-fade className="relative grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3 md:justify-self-start md:w-full md:max-w-[220px]" role="group" aria-label="Add the agents you use">
          <p className="col-span-3 text-xs text-subtle md:absolute md:-top-7 md:left-0 md:col-span-1">Add the agents you use</p>
          {AGENTS.map((label, i) => {
            const on = selected.includes(i)
            return (
              <button
                type="button"
                key={label}
                ref={(el) => { agentRefs.current[i] = el as unknown as HTMLDivElement }}
                onClick={() => toggle(i)}
                aria-pressed={on}
                className={`reveal ${card} cf-agent px-3 py-3`}
                data-visible={visible}
                data-dim={!on}
                data-on={on}
                style={{ ['--d' as string]: `${400 + i * 100}ms` }}
              >
                <span className="flex items-center gap-2">
                  <AgentLogo name={label} className="cf-agent-logo h-4 w-4 shrink-0 text-foreground" />
                  <span className="block min-w-0 flex-1 text-[13px] font-medium leading-tight sm:truncate sm:text-sm">{label}</span>
                  <span className="cf-agent-mark hidden h-5 w-5 shrink-0 items-center justify-center rounded-full border sm:flex" aria-hidden="true">
                    {on ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                  </span>
                </span>
                <span className="mt-0.5 hidden text-xs text-subtle sm:block">{on ? 'Connected over MCP' : 'Disconnected'}</span>
              </button>
            )
          })}
          {/* not functional: shows ConFuse works with any MCP agent */}
          <span
            className="reveal hidden w-fit items-center gap-2 rounded-full border border-dashed border-foreground/20 bg-card py-1 pl-1.5 pr-1.5 text-[12px] text-muted-foreground md:inline-flex"
            data-visible={visible}
            style={{ ['--d' as string]: '700ms' }}
            title="Any agent that speaks MCP"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-foreground/20" aria-hidden="true"><Plus className="h-3 w-3" /></span>
            Add another agent
            <span className="flex -space-x-1.5" aria-hidden="true">
              {['Codex', 'GitHub Copilot', 'Gemini'].map((n, k) => (
                <span key={n} className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card" style={{ zIndex: 3 - k }}>
                  <AgentLogo name={n} className="h-3.5 w-3.5 text-foreground" />
                </span>
              ))}
            </span>
          </span>
        </div>

        {/* ConFuse */}
        <div ref={coreWrap} className="relative flex flex-col items-center justify-self-center">
          {/* the name sits on top of the mark, like a wordmark lockup; absolute so the brain stays centred on its lines */}
          <span data-zoom-fade className="absolute bottom-full left-1/2 -mb-3 -translate-x-1/2 whitespace-nowrap rounded bg-[hsl(var(--window))] px-1.5 text-[15px] font-semibold tracking-[-0.02em]">ConFuse</span>
          <div
            ref={core}
            data-zoom-target
            className="cf-core flex h-28 w-28 items-center justify-center md:h-32 md:w-32"
          >
            <LogoMark className="h-20 w-auto text-foreground md:h-24" />
          </div>
        </div>

        {/* what ConFuse unifies, by category */}
        <div data-zoom-fade className="relative grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-2.5 md:justify-self-end md:w-full md:max-w-[260px]" role="group" aria-label="Sources">
          {SOURCE_CATEGORIES.map((c, i) => (
            <div
              key={c.id}
              ref={(el) => { srcRefs.current[i] = el }}
              className={`reveal ${card} cursor-default px-3 py-2.5`}
              data-visible={visible}
              data-on={active[i]}
              style={{ ['--d' as string]: `${i * 80}ms` }}
            >
              <div className="flex items-center gap-2">
                <c.icon className="h-4 w-4 text-subtle" aria-hidden="true" />
                <span className="text-sm font-medium text-foreground">{c.name}</span>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1">
                {c.items.map((it) => (
                  <li key={it.label} className="cf-pill inline-flex items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-xs text-muted-foreground" data-pick={picked[i] && ANSWER[i]?.item === it.label}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.icon && <img src={it.icon} alt="" className={`h-3.5 w-3.5 object-contain ${iconTone(it.icon)} ${it.iconDark ? 'dark:hidden' : ''}`} />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.iconDark && <img src={it.iconDark} alt="" className="hidden h-3.5 w-3.5 object-contain dark:block" />}
                    {it.glyph && <it.glyph className="h-3 w-3 shrink-0 text-foreground/60" />}
                    {it.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* balls ride whole trips above the brain: agent -> sources (question), sources -> agent (context) */}
        <svg
          data-zoom-fade
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
          aria-hidden="true"
        >
          {pulses.map((p) => (
            <path
              key={p.id}
              d={p.d}
              pathLength={1}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              className="cf-trip"
              style={{ ['--dur' as string]: `${p.dur}ms` }}
            />
          ))}
        </svg>
      </div>


      </div>

      {/* after the first answer: a cue to keep scrolling, floating at the bottom of the window; it runs the zoom on the way down */}
      {phase === 'answered' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center">
        <button
          type="button"
          data-zoom-fade
          onClick={() => {
            // smooth scroll runs the zoom into the brain on the way down
            const el = document.getElementById('whats-confuse')
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' })
          }}
          className="stage-in pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[14px] font-medium text-background shadow-[0_8px_24px_-8px_rgb(0_0_0/.35)] transition-opacity hover:opacity-85"
        >
          What&apos;s ConFuse?
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        </div>
      )}
    </div>
    </div>

    </>
  )
}
