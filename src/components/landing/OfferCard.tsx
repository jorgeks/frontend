'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

/** Days, hours, minutes and seconds left, as two-digit strings. */
function parts(ms: number | null) {
  if (ms === null) return ['--', '--', '--', '--']
  const s = Math.max(0, Math.floor(ms / 1000))
  const p = (n: number) => String(n).padStart(2, '0')
  return [p(Math.floor(s / 86400)), p(Math.floor(s / 3600) % 24), p(Math.floor(s / 60) % 60), p(s % 60)]
}

const UNITS = ['days', 'hrs', 'min', 'sec']
const green = 'text-[hsl(142_72%_32%)] dark:text-[hsl(142_70%_58%)]'

function EarlyAccess() {
  return (
    <span className={`inline-flex items-center gap-2 text-[13px] font-medium ${green}`}>
      <span className="live-dot relative h-2 w-2 rounded-full bg-[hsl(142_72%_45%)]" aria-hidden="true" />
      Early access
    </span>
  )
}

/** The time left as four tiles, like a macOS timer widget. */
function Countdown({ left, tile }: { left: number | null; tile: string }) {
  return (
    <div className="flex gap-2" aria-label="Time left in the offer">
      {parts(left).map((v, i) => (
        <div key={UNITS[i]} className={`flex w-[62px] flex-col items-center rounded-[12px] py-2 ${tile}`}>
          <span className="font-mono text-[22px] leading-none tabular-nums">{v}</span>
          <span className="mt-1.5 text-[11px] text-muted-foreground">{UNITS[i]}</span>
        </div>
      ))}
    </div>
  )
}

const primary = 'inline-flex h-11 items-center gap-2 rounded-full bg-[hsl(142_72%_30%)] px-5 text-[15px] font-medium text-white shadow-[inset_0_1px_0_hsl(0_0%_100%/.2),0_1px_2px_rgba(0,0,0,.15)] transition-colors hover:bg-[hsl(142_72%_26%)] dark:bg-[hsl(142_60%_36%)] dark:hover:bg-[hsl(142_60%_40%)]'
const secondary = 'inline-flex h-11 items-center rounded-full bg-foreground/[.06] px-5 text-[15px] transition-colors hover:bg-foreground/10 dark:bg-foreground/10 dark:hover:bg-foreground/15'

function Buttons({ secondaryClass = secondary }: { secondaryClass?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/auth/login" className={primary}>Get Launch Offer <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      <Link href="/pricing" className={secondaryClass}>View Pricing</Link>
    </div>
  )
}

/** a: the offer inside a small macOS window. b: open layout with a glass timer widget. */
export function OfferCard({ variant, left }: { variant: string; left: number | null }) {
  if (variant === 'a') {
    return (
      <div className="frame overflow-hidden">
        <div className="window-bar relative bg-card/70">
          <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="pointer-events-none absolute inset-x-0 text-center text-[13px] text-muted-foreground">Launch offer</span>
        </div>
        <div className="p-7">
          <EarlyAccess />
          <h2 className="mt-4 text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.25rem]">Get 2 months of Pro, free.</h2>
          <p className="mt-2 text-lg text-muted-foreground">Limited spots.</p>
          <div className="mt-6"><Countdown left={left} tile="bg-foreground/[.05] dark:bg-foreground/[.08]" /></div>
          <div className="mt-7"><Buttons /></div>
        </div>
      </div>
    )
  }
  return (
    <div>
      <span className="notif inline-flex items-center rounded-full px-3.5 py-1.5"><EarlyAccess /></span>
      <h2 className="mt-5 text-3xl font-normal leading-[1.12] tracking-[-0.02em] md:text-[2.75rem]">Get 2 months of Pro, free.<br /><span className="text-muted-foreground">Limited spots.</span></h2>
      <div className="notif mt-7 inline-flex rounded-[22px] p-2"><Countdown left={left} tile="bg-foreground/[.04] dark:bg-foreground/[.06]" /></div>
      <div className="mt-7"><Buttons secondaryClass="notif inline-flex h-11 items-center rounded-full px-5 text-[15px]" /></div>
    </div>
  )
}
