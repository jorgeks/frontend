'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { format, useOfferLeft } from './LaunchBadge'

/** The launch offer as an in-page call to action: the hero badge's copy and countdown, with the existing CTAs. */
export function OfferBand({ compact = false }: { compact?: boolean }) {
  const left = useOfferLeft()
  if (left !== null && left <= 0) return null
  return (
    <div className={`offer-band relative overflow-hidden rounded-[24px] border border-border ${compact ? 'p-6' : 'p-8 md:p-12'}`}>
      <div className={`flex flex-col gap-6 ${compact ? '' : 'md:flex-row md:items-center md:justify-between'}`}>
        <div>
          <p className="font-mono text-[12px] text-[hsl(var(--brand))]">Launch week</p>
          <p className={`mt-2 font-normal tracking-[-0.02em] ${compact ? 'text-2xl' : 'text-3xl md:text-[2.5rem] md:leading-[1.1]'}`}>Get 2 months of Pro, free.<br />This week only.</p>
          <p className="mt-4 font-mono text-[15px] tabular-nums text-foreground/80" aria-label="Time left in the offer">{left === null ? ' ' : format(left)} left</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/auth/login" className="inline-flex h-11 items-center gap-2 rounded-full bg-[hsl(322_55%_30%)] px-5 text-[15px] font-medium text-white dark:bg-[hsl(322_50%_38%)]">Get Started Free <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          <Link href="/pricing" className="inline-flex h-11 items-center rounded-full border border-border bg-card px-5 text-[15px]">View Pricing</Link>
        </div>
      </div>
    </div>
  )
}

/** The page's closing call to action: the launch offer while it runs, the usual closing section after. */
export function ClosingOffer({ fallback }: { fallback: React.ReactNode }) {
  const left = useOfferLeft()
  if (left !== null && left <= 0) return <>{fallback}</>
  return (
    <section className="relative py-16 md:py-24">
      <div className="container-lg"><OfferBand /></div>
    </section>
  )
}
