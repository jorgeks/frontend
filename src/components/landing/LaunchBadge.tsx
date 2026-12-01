'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

/** Launch week pill under review: a, b, c or d (see each branch below); `?pill=x` previews another one. */
export const PILL_DEFAULT: Pill = 'b'
type Pill = 'a' | 'b' | 'c' | 'd'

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
  const [PILL, setPill] = useState<Pill>(PILL_DEFAULT)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('pill')
    if (q === 'a' || q === 'b' || q === 'c' || q === 'd') setPill(q)
  }, [])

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

  const time = <span className="tabular-nums">{left === null ? ' ' : format(left)}</span>
  const label = 'Launch week: get 2 months of Pro, free. This week only.'
  const arrow = <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
  const sep = <span className="hidden h-3.5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />

  // A: the offer carries the weight, "Launch week" is a quiet label, the time left plain text
  if (PILL === 'a') return (
    <Link href="/pricing" className="notif rise group inline-flex max-w-full items-center gap-3 rounded-full py-2 pl-4 pr-3.5 text-sm" aria-label={label}>
      <span className="hidden shrink-0 text-muted-foreground sm:inline">Launch week</span>
      {sep}
      <span className="min-w-0 truncate text-muted-foreground">Get <b className="font-semibold text-foreground">2 months of Pro, free</b>. This week only.</span>
      {sep}
      <span className="shrink-0 whitespace-nowrap font-mono text-[12.5px] text-muted-foreground">{time}</span>
      <span className="text-muted-foreground">{arrow}</span>
    </Link>
  )
  // B: same, with the time left in a dark capsule that reads as the button
  if (PILL === 'b') return (
    <Link href="/pricing" className="notif rise group inline-flex max-w-full items-center gap-3 rounded-full py-1 pl-4 pr-1 text-sm" aria-label={label}>
      <span className="hidden shrink-0 text-muted-foreground sm:inline">Launch week</span>
      {sep}
      <span className="min-w-0 truncate text-muted-foreground">Get <b className="font-semibold text-foreground">2 months of Pro, free</b>. This week only.</span>
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-foreground px-3 py-1 font-mono text-[12.5px] text-background">{time}{arrow}</span>
    </Link>
  )
  // C: the offer in the brand's plum, everything else quiet
  if (PILL === 'c') return (
    <Link href="/pricing" className="notif rise group inline-flex max-w-full items-center gap-3 rounded-full py-2 pl-4 pr-3.5 text-sm" aria-label={label}>
      <span className="hidden shrink-0 text-muted-foreground sm:inline">Launch week</span>
      {sep}
      <span className="min-w-0 truncate text-muted-foreground">Get <b className="font-semibold text-[hsl(322_55%_30%)] dark:text-[hsl(322_100%_81%)]">2 months of Pro, free</b>. This week only.</span>
      {sep}
      <span className="shrink-0 whitespace-nowrap font-mono text-[12.5px] text-muted-foreground">{time}</span>
      <span className="text-muted-foreground">{arrow}</span>
    </Link>
  )
  // D: an inverted pill (dark on the light page, light on the dark one)
  return (
    <Link href="/pricing" className="rise group inline-flex max-w-full items-center gap-3 rounded-full bg-foreground py-2 pl-4 pr-3.5 text-sm text-background/65 shadow-[0_8px_24px_-10px_rgba(0,0,0,.35)] transition-transform duration-200 hover:-translate-y-px" aria-label={label}>
      <span className="hidden shrink-0 sm:inline">Launch week</span>
      <span className="hidden h-3.5 w-px shrink-0 bg-background/20 sm:block" aria-hidden="true" />
      <span className="min-w-0 truncate">Get <b className="font-semibold text-background">2 months of Pro, free</b>. This week only.</span>
      <span className="hidden h-3.5 w-px shrink-0 bg-background/20 sm:block" aria-hidden="true" />
      <span className="shrink-0 whitespace-nowrap font-mono text-[12.5px]">{time}</span>
      {arrow}
    </Link>
  )
}
