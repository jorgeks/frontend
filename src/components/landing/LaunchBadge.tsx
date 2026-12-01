'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'


/**
 * Launch week offer: 2 months of Pro free, for one week.
 * End of the offer; after it the badge goes back to the "Now live" line.
 */
export const OFFER_ENDS = new Date('2026-12-07T23:59:59+08:00')

const pad = (n: number) => String(n).padStart(2, '0')

export function format(ms: number) {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  return `${d}d ${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
}

/** Milliseconds left in the offer; null until mounted, so the server and the first client render agree. */
export function useOfferLeft() {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setLeft(OFFER_ENDS.getTime() - Date.now())
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])
  return left
}

export function LaunchBadge() {
  const left = useOfferLeft()

  const base =
    'rise group inline-flex max-w-full items-center gap-3 rounded-full border border-border bg-card text-sm text-muted-foreground transition-colors duration-150 hover:border-foreground/20'

  if (left !== null && left <= 0) {
    return (
      <a href="#live-demo" className={`${base} px-3.5 py-1.5`}>
        <span className="shrink-0 whitespace-nowrap font-mono text-[12px] text-subtle">Now live</span>
        <span className="hidden h-3.5 w-px shrink-0 bg-border min-[420px]:block" aria-hidden="true" />
        <span className="hidden min-w-0 truncate text-foreground min-[420px]:inline">The Context Layer for coding agents is here</span>
        <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
      </a>
    )
  }

  const time = <span className="inline-block min-w-[10.5ch] text-center tabular-nums">{left === null ? '\u00a0' : format(left)}</span>
  const label = 'Early access: get 2 months of Pro, free. Limited spots.'
  const arrow = <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
  const green = 'text-[hsl(142_72%_32%)] dark:text-[hsl(142_70%_58%)]'

  // the offer carries the weight, the label says what it is, the time left reads as the button
  return (
    <Link href="/pricing" className="notif rise group inline-flex max-w-full items-center gap-3 rounded-full py-1 pl-4 pr-1 text-sm" aria-label={label}>
      {/* a live dot: the offer is open right now */}
      <span className={`hidden shrink-0 items-center gap-2 font-medium sm:inline-flex ${green}`}>
        <span className="live-dot relative h-2 w-2 rounded-full bg-[hsl(142_72%_45%)]" aria-hidden="true" />
        Early access
      </span>
      <span className="hidden h-3.5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />
      <span className="min-w-0 truncate text-muted-foreground">Get <b className="font-semibold text-foreground">2 months of Pro, free</b>. Limited spots.</span>
      <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full h-[30px] px-3 font-mono text-[12.5px] bg-foreground/[.06] text-foreground dark:bg-foreground/10`} aria-label="Time left in the offer">{time}{arrow}</span>
    </Link>
  )
}
