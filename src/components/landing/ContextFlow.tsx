'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { SOURCE_CATEGORIES, iconTone } from './integrations'
import { useInView } from './Reveal'
import { AgentLogo } from './AgentLogos'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Agent clients the product's own help copy names for the MCP server. */
const AGENTS = ['Cursor', 'Windsurf', 'Claude Desktop']

const IN_STEP = 0.12
const OUT_START = 0.75

type Line = { d: string; delay: number }

type Focus = { kind: 'src' | 'agent'; i: number } | null

/**
 * Product scene, interactive (ratel.sh pattern: the diagram is the
 * explanation). Pick a source category or an agent and its path through
 * ConFuse lights up while the rest dims. Until the visitor touches it, it steps through the paths on its own, one every 2.6s, in a fixed order.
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
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [focus, setFocus] = useState<Focus>(null)
  const [touched, setTouched] = useState(false)

  // Guided tour until the first interaction: sources, then agents, in order.
  useEffect(() => {
    if (!visible || touched) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const order: Focus[] = [
      ...SOURCE_CATEGORIES.map((_, i) => ({ kind: 'src' as const, i })),
      ...AGENTS.map((_, i) => ({ kind: 'agent' as const, i })),
    ]
    let k = 0
    setFocus(order[0])
    const t = window.setInterval(() => {
      k = (k + 1) % order.length
      setFocus(order[k])
    }, 2600)
    return () => window.clearInterval(t)
  }, [visible, touched])

  const pick = (f: Focus) => {
    setTouched(true)
    setFocus(f)
  }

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
      // Orthogonal routing with rounded elbows (circuit / bus style): each
      // line leaves its card, runs to a shared bus halfway across, turns,
      // and enters ConFuse head-on. Vertical on phones.
      const R = 10
      const elbow = (x1: number, y1: number, x2: number, y2: number, bus: number) => {
        if (vertical) {
          const dx = x2 - x1
          if (Math.abs(dx) < 1) return `M${x1},${y1} V${y2}`
          const r = Math.min(R, Math.abs(dx) / 2, Math.abs(bus - y1), Math.abs(y2 - bus))
          const sx = Math.sign(dx)
          return `M${x1},${y1} V${bus - r} Q${x1},${bus} ${x1 + sx * r},${bus} H${x2 - sx * r} Q${x2},${bus} ${x2},${bus + r} V${y2}`
        }
        const dy = y2 - y1
        if (Math.abs(dy) < 1) return `M${x1},${y1} H${x2}`
        const r = Math.min(R, Math.abs(dy) / 2, Math.abs(bus - x1), Math.abs(x2 - bus))
        const sy = Math.sign(dy)
        return `M${x1},${y1} H${bus - r} Q${bus},${y1} ${bus},${y1 + sy * r} V${y2 - sy * r} Q${bus},${y2} ${bus + r},${y2} H${x2}`
      }
      const next: Line[] = []
      const srcEls = srcRefs.current.filter(Boolean) as HTMLDivElement[]
      const agentEls = agentRefs.current.filter(Boolean) as HTMLDivElement[]
      const srcEdge = vertical
        ? Math.max(...srcEls.map((el) => el.getBoundingClientRect().bottom - br.top))
        : Math.max(...srcEls.map((el) => el.getBoundingClientRect().right - br.left))
      const agentEdge = vertical
        ? Math.min(...agentEls.map((el) => el.getBoundingClientRect().top - br.top))
        : Math.min(...agentEls.map((el) => el.getBoundingClientRect().left - br.left))
      const inBus = vertical ? (srcEdge + (cr.top - br.top)) / 2 : (srcEdge + (cr.left - br.left)) / 2
      const outBus = vertical ? (wr.bottom - br.top + agentEdge) / 2 : (cr.right - br.left + agentEdge) / 2
      srcEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push({
          d: elbow(
            vertical ? r.left - br.left + r.width / 2 : r.right - br.left,
            vertical ? r.bottom - br.top : r.top - br.top + r.height / 2,
            vertical ? cx : cr.left - br.left,
            vertical ? cr.top - br.top : cy,
            inBus
          ),
          delay: i * IN_STEP,
        })
      })
      agentEls.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        next.push({
          d: elbow(
            vertical ? cx : cr.right - br.left,
            vertical ? wr.bottom - br.top + 4 : cy,
            vertical ? r.left - br.left + r.width / 2 : r.left - br.left,
            vertical ? r.top - br.top : r.top - br.top + r.height / 2,
            outBus
          ),
          delay: OUT_START + i * IN_STEP,
        })
      })
      setSize({ w: br.width, h: br.height })
      setLines(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const nSrc = SOURCE_CATEGORIES.length
  const lineLit = (i: number) => {
    if (!focus) return false
    if (focus.kind === 'src') return i === focus.i || i >= nSrc
    return i < nSrc || i === nSrc + focus.i
  }
  const srcDim = (i: number) => focus !== null && focus.kind === 'src' && focus.i !== i
  const agentDim = (i: number) => focus !== null && focus.kind === 'agent' && focus.i !== i
  const focusKey = focus ? `${focus.kind}-${focus.i}` : 'none'

  const card = 'cf-card rounded-[10px] border bg-card text-left shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <div ref={viewRef} data-visible={visible} className="frame relative overflow-hidden" onMouseLeave={() => touched && setFocus(null)}>
      {/* macOS-style title bar */}
      <div className="window-bar bg-card/70" data-zoom-fade>
        <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
        <span className="flex-1 text-center text-[13px] text-muted-foreground">Context Layer</span>
        <span className="hidden font-mono text-xs text-subtle sm:inline">sources → confuse → agents</span>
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
          {lines.map((l, i) => (
            <g key={i}>
              <path
                d={l.d}
                pathLength={100}
                fill="none"
                strokeWidth={1}
                className="beam-base cf-line"
                data-lit={lineLit(i)}
                data-dim={focus !== null && !lineLit(i)}
                style={{ ['--d' as string]: `${i * 0.05}s` }}
              />
              {lineLit(i) && (
                <g key={focusKey}>
                  <path d={l.d} pathLength={100} fill="none" strokeWidth={1.25} className="cf-trace cf-trace-ink" style={{ ['--d' as string]: `${i >= nSrc ? 0.25 : 0}s` }} />
                  <path d={l.d} pathLength={100} fill="none" strokeWidth={2} strokeLinecap="round" className="cf-pulse" style={{ ['--d' as string]: `${i >= nSrc ? 0.45 : 0.1}s` }} />
                </g>
              )}
            </g>
          ))}
        </svg>

        {/* what ConFuse unifies, by category */}
        <div data-zoom-fade className="relative grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-3 md:justify-self-start md:w-full md:max-w-[280px]" role="group" aria-label="Sources">
          {SOURCE_CATEGORIES.map((c, i) => (
            <button
              type="button"
              key={c.id}
              ref={(el) => { srcRefs.current[i] = el as unknown as HTMLDivElement }}
              onMouseEnter={() => pick({ kind: 'src', i })}
              onFocus={() => pick({ kind: 'src', i })}
              onClick={() => pick({ kind: 'src', i })}
              aria-pressed={focus?.kind === 'src' && focus.i === i}
              className={`reveal ${card} px-3 py-2.5`}
              data-visible={visible}
              data-dim={srcDim(i)}
              data-on={focus?.kind === 'src' && focus.i === i}
              style={{ ['--d' as string]: `${i * 80}ms` }}
            >
              <div className="flex items-center gap-2">
                <c.icon className="h-4 w-4 text-subtle" aria-hidden="true" />
                <span className="text-sm font-medium text-foreground">{c.name}</span>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {c.items.map((it) => (
                  <li key={it.label} className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.icon && <img src={it.icon} alt="" className={`h-3.5 w-3.5 object-contain ${iconTone(it.icon)} ${it.iconDark ? 'dark:hidden' : ''}`} />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {it.iconDark && <img src={it.iconDark} alt="" className="hidden h-3.5 w-3.5 object-contain dark:block" />}
                    {it.label}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>

        {/* ConFuse */}
        <div ref={coreWrap} className="relative flex flex-col items-center gap-3 justify-self-center">
          <div
            ref={core}
            data-zoom-target
            className="cf-core flex h-28 w-28 items-center justify-center rounded-[24px] border border-border bg-card shadow-card md:h-32 md:w-32"
            data-on={focus !== null}
          >
            <LogoMark className="h-14 w-auto text-foreground md:h-16" />
          </div>
          <span data-zoom-fade className="relative rounded bg-[hsl(var(--window))] px-2 text-sm font-medium tracking-[-0.01em]">ConFuse</span>
        </div>

        {/* agents */}
        <div data-zoom-fade className="relative grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-6 md:justify-self-end md:w-full md:max-w-[240px]" role="group" aria-label="Coding agents">
          {AGENTS.map((label, i) => (
            <button
              type="button"
              key={label}
              ref={(el) => { agentRefs.current[i] = el as unknown as HTMLDivElement }}
              onMouseEnter={() => pick({ kind: 'agent', i })}
              onFocus={() => pick({ kind: 'agent', i })}
              onClick={() => pick({ kind: 'agent', i })}
              aria-pressed={focus?.kind === 'agent' && focus.i === i}
              className={`reveal ${card} px-3 py-3`}
              data-visible={visible}
              data-dim={agentDim(i)}
              data-on={focus?.kind === 'agent' && focus.i === i}
              style={{ ['--d' as string]: `${400 + i * 100}ms` }}
            >
              <span className="flex items-center gap-2">
                <AgentLogo name={label} className="h-4 w-4 shrink-0 text-foreground" />
                <span className="block min-w-0 text-[13px] font-medium leading-tight sm:truncate sm:text-sm">{label}</span>
              </span>
              <span className="sr-only"> (coding agent)</span>
              <span className="mt-0.5 hidden text-xs text-subtle sm:block">Connected over MCP</span>
            </button>
          ))}
        </div>
      </div>
      </div>

    </div>
  )
}
