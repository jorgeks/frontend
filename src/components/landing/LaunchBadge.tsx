'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'

/** Notification look under review: 'glass' (plain macOS) or 'tint' (glass over the brand's colours). */
export const NOTIF_STYLE: 'glass' | 'tint' = 'tint'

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

  // launch week: a macOS notification banner from the ConFuse app
  return (
    <Link href="/pricing" className="notif rise group flex w-full max-w-[460px] items-center gap-3 rounded-[18px] p-2.5 pr-3 text-left" data-style={NOTIF_STYLE}>
      <span className="notif-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]" aria-hidden="true">
        <LogoMark className="h-auto w-[26px] text-white" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2 text-[11.5px] text-muted-foreground">
          <span className="font-medium uppercase tracking-[0.04em]">ConFuse</span>
          <span>now</span>
        </span>
        <span className="block text-[13.5px] font-semibold leading-snug text-foreground">Launch week</span>
        <span className="block truncate text-[13px] leading-snug text-muted-foreground">Get 2 months of Pro, free. This week only.</span>
      </span>
      <span
        className="notif-timer inline-flex shrink-0 items-center gap-1 self-center whitespace-nowrap rounded-full bg-[hsl(322_55%_30%)] px-2.5 py-1 font-mono text-[12px] font-medium tabular-nums text-white dark:bg-[hsl(322_50%_38%)]"
        aria-label="Time left in the offer"
      >
        <span className="min-w-[10.5ch] text-center">{left === null ? ' ' : format(left)}</span>
        <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
