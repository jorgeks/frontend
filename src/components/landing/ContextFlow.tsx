'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { LOGO_VIEWBOX } from '@/components/brand/logo-path'
import { BRAIN_ANCHORS, BRAIN_ROUTES } from './brain-routes'
import { SOURCE_CATEGORIES, iconTone } from './integrations'
import { useInView } from './Reveal'
import { ArrowDown, Check, Plus } from 'lucide-react'
import { AgentLogo } from './AgentLogos'
import { AGENTS, useAgent } from './agent-context'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Tentacle taper: [share of the path next to the brain, stroke width]. */
const TAPER: [number, number][] = [[0.45, 1.8], [0.22, 2.5], [0.09, 3.3]]

const IN_STEP = 0.12
const OUT_START = 0.75

type Line = { d: string; delay: number; a: [number, number]; b: [number, number] }

/** One ball's whole trip (source -> brain -> agent), ms. */
const TRIP_MS = 3200
/** Share of the trip spent on the source tentacle: that line stays lit this long. */
const SRC_SHARE = 0.38
/** Pauses between sends, per source, cycled: irregular so lines never fire in step. */
const GAPS = [
  [900, 4200, 2600, 5400],
  [2400, 3100, 6000, 1800],
  [4100, 2200, 3600, 5000],
  [1600, 5600, 2900, 3800],
]

/**
 * Product scene. The visitor adds the agents they use on the right (one or
 * several; the live demo below follows the last one added). Every source on
 * the left sends data now and then, with pauses: a ball rides its tentacle,
 * runs through the brain's strokes and comes out to each added agent. Until
 * an agent is added, every agent reads "Disconnected" and nothing flows. A source line is ink
 * only while it sends, then eases back to the resting grey.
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
  const { selected, toggle } = useAgent()
  const selRef = useRef(selected)
  selRef.current = selected
  const [active, setActive] = useState<boolean[]>(() => SOURCE_CATEGORIES.map(() => false))
  // each pulse keeps the agents it was sent to, so changing the pick mid-trip doesn't make it jump
  const [pulses, setPulses] = useState<{ id: number; src: number; to: number[] }[]>([])

  // Each source sends on its own irregular rhythm while the scene is visible.
  useEffect(() => {
    if (!visible) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers: number[] = []
    let id = 0
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    SOURCE_CATEGORIES.forEach((_, si) => {
      let k = 0
      const send = () => {
        const pid = ++id
        // nothing flows until an agent is connected
        if (selRef.current.length) {
          setPulses((p) => [...p, { id: pid, src: si, to: [...selRef.current] }])
          setActive((a) => a.map((v, j) => (j === si ? true : v)))
          at(TRIP_MS * SRC_SHARE, () => setActive((a) => a.map((v, j) => (j === si ? false : v))))
          at(TRIP_MS + 50, () => setPulses((p) => p.filter((x) => x.id !== pid)))
        }
        const gaps = GAPS[si % GAPS.length]
        at(TRIP_MS * SRC_SHARE + gaps[k++ % gaps.length], send)
      }
      at(GAPS[si % GAPS.length][0], send)
    })
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [visible])

  useIso(() => {
    const measure = () => {
      const b = box.current, c = core.current
      if (!b || !c) return
      const br = b.getBoundingClientRect()
      const cr = c.getBoundingClientRect()
      const wr = coreWrap.current?.getBoundingClientRect() ?? cr
      const vertical = br.width < 768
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
      const curve = (x1: number, y1: number, x2: number, y2: number) =>
        vertical
          ? `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`
          : `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`
      const line = (x1: number, y1: number, x2: number, y2: number, delay: number): Line =>
        ({ d: curve(x1, y1, x2, y2), delay, a: [x1, y1], b: [x2, y2] })
      const next: Line[] = []
      const srcEls = srcRefs.current.filter(Boolean) as HTMLDivElement[]
      const agentEls = agentRefs.current.filter(Boolean) as HTMLDivElement[]
      srcEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push(line(
          vertical ? r.left - br.left + r.width / 2 : r.right - br.left,
          vertical ? r.bottom - br.top : r.top - br.top + r.height / 2,
          ...inA[Math.min(i, inA.length - 1)],
          i * IN_STEP,
        ))
      })
      agentEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push(line(
          ...outA[Math.min(i, outA.length - 1)],
          vertical ? r.left - br.left + r.width / 2 : r.left - br.left,
          vertical ? r.top - br.top : r.top - br.top + r.height / 2,
          OUT_START + i * IN_STEP,
        ))
      })
      // full journeys: source tentacle -> through the brain -> agent tentacle
      const nS = srcEls.length
      const trips: Record<string, string> = {}
      for (let si = 0; si < nS; si++) {
        for (let ai = 0; ai < agentEls.length; ai++) {
          const route = BRAIN_ROUTES[`${Math.min(si, inA.length - 1)}-${Math.min(ai, outA.length - 1)}`] ?? []
          const mid = route.map(toBox).map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
          trips[`${si}-${ai}`] = `${next[si].d} ${mid} ${next[nS + ai].d.replace(/^M/, 'L')}`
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
    <div ref={viewRef} data-visible={visible} className="frame relative overflow-hidden">
      {/* macOS-style title bar */}
      <div className="window-bar bg-card/70" data-zoom-fade>
        <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
        <span className="flex-1 pr-14 text-center text-[13px] text-muted-foreground">Live demo</span>
      </div>

      <div className="p-5 sm:p-8 md:p-10">
      <div ref={box} className="relative grid grid-cols-1 items-center gap-12 md:grid-cols-[1fr_auto_1fr] md:gap-8">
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

        {/* what ConFuse unifies, by category */}
        <div data-zoom-fade className="relative grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-3 md:justify-self-start md:w-full md:max-w-[280px]" role="group" aria-label="Sources">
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
                  <li key={it.label} className="inline-flex items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-xs text-muted-foreground">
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

        {/* ConFuse */}
        <div ref={coreWrap} className="relative flex flex-col items-center gap-3 justify-self-center">
          <div
            ref={core}
            data-zoom-target
            className="cf-core flex h-28 w-28 items-center justify-center md:h-32 md:w-32"
          >
            <LogoMark className="h-20 w-auto text-foreground md:h-24" />
          </div>
          {/* fixed height so swapping label for button never moves the brain */}
          <div className="flex h-7 items-center">
          {selected.length ? (
            // once an agent is connected: on to the problem section, through the zoom
            <button
              type="button"
              data-zoom-fade
              onClick={() => {
                // smooth scroll runs the zoom into the brain on the way down
                const el = document.getElementById('whats-confuse')
                if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' })
              }}
              className="stage-in relative inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground px-3 text-[13px] font-medium text-background transition-opacity hover:opacity-85"
            >
              What&apos;s ConFuse?
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span data-zoom-fade className="relative rounded bg-[hsl(var(--window))] px-2 text-sm font-medium tracking-[-0.01em]">ConFuse</span>
          )}
          </div>
        </div>

        {/* agents: the visitor adds the ones they use */}
        <div data-zoom-fade className="relative grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-6 md:justify-self-end md:w-full md:max-w-[240px]" role="group" aria-label="Add the agents you use">
          <p className="col-span-3 text-xs text-subtle md:absolute md:-top-7 md:left-0 md:col-span-1">Add an agent to begin</p>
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
        </div>

        {/* balls ride whole trips, above the brain: source -> through the mark -> agent */}
        <svg
          data-zoom-fade
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
          aria-hidden="true"
        >
          {pulses.flatMap((p) => p.to.map((a) => (
            <path
              key={`${p.id}-${a}`}
              d={trips[`${p.src}-${a}`]}
              pathLength={1}
              fill="none"
              strokeWidth={6}
              strokeLinecap="round"
              className="cf-trip"
              style={{ ['--dur' as string]: `${TRIP_MS}ms` }}
            />
          )))}
        </svg>
      </div>
      </div>

    </div>
  )
}
