'use client'

/** Deck v9: 84% use AI coding tools, 33% trust the output. Design options for the problem scene. */
const LINE = "A trust gap better models won't fix."
const pink = 'hsl(var(--brand-soft))'

function Caption({ className = 'mt-3' }: { className?: string }) {
  return <p className={`${className} font-mono text-[12px] text-subtle`}>{LINE}</p>
}

function Bars() {
  const rows = [
    { v: 84, l: 'use AI coding tools', c: 'hsl(var(--foreground) / .75)' },
    { v: 33, l: 'trust the output', c: pink },
  ]
  return (
    <div className="max-w-[440px] space-y-3">
      {rows.map((r) => (
        <div key={r.l}>
          <div className="mb-1.5 flex items-baseline justify-between text-[14px] text-muted-foreground">
            <span>{r.l}</span><span className="clock-digits text-[15px] font-semibold text-foreground">{r.v}%</span>
          </div>
          <div className="h-2 rounded-full bg-foreground/[.07]"><div className="h-full rounded-full" style={{ width: `${r.v}%`, background: r.c }} /></div>
        </div>
      ))}
      <Caption />
    </div>
  )
}

function Ring({ v, c }: { v: number; c: string }) {
  const r = 26, L = 2 * Math.PI * r
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
      <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-foreground/[.08]" />
      <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={c} strokeDasharray={`${(v / 100) * L} ${L}`} />
    </svg>
  )
}

function Rings() {
  const rows = [
    { v: 84, l: 'use AI coding tools', c: 'hsl(var(--foreground) / .75)' },
    { v: 33, l: 'trust the output', c: pink },
  ]
  return (
    <div className="notif inline-flex items-center gap-6 rounded-[22px] px-5 py-3.5">
      {rows.map((r) => (
        <div key={r.l} className="flex items-center gap-3">
          <div className="relative"><Ring v={r.v} c={r.c} /><span className="clock-digits absolute inset-0 flex items-center justify-center text-[15px] font-semibold">{r.v}%</span></div>
          <span className="max-w-[90px] text-[13px] leading-snug text-muted-foreground">{r.l}</span>
        </div>
      ))}
      <span className="hidden max-w-[120px] border-l border-border pl-5 font-mono text-[11px] leading-snug text-subtle xl:block">{LINE}</span>
    </div>
  )
}

function Dots() {
  return (
    <div>
      <div className="grid w-fit grid-cols-[repeat(25,6px)] gap-[5px]" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className="h-[6px] w-[6px] rounded-full" style={{ background: i < 33 ? pink : i < 84 ? 'hsl(var(--foreground) / .7)' : 'hsl(var(--foreground) / .12)' }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-muted-foreground">
        <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-foreground/70" /><b className="clock-digits font-semibold text-foreground">84%</b> use AI coding tools</span>
        <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: pink }} /><b className="clock-digits font-semibold text-foreground">33%</b> trust the output</span>
      </div>
      <Caption className="mt-2" />
    </div>
  )
}

function Sentence({ tone }: { tone: string | null }) {
  if (!tone) {
    return (
      <div className="max-w-[500px]">
        <p className="text-xl leading-snug text-muted-foreground">
          <b className="font-medium text-foreground">84%</b> use AI coding tools.{' '}
          <b className="font-medium text-foreground underline decoration-[hsl(var(--brand))] decoration-2 underline-offset-4">33%</b> trust the output.
        </p>
        <Caption className="mt-2" />
      </div>
    )
  }
  // colour versions: the gap itself in brand magenta, the caption in the body face
  return (
    <div className="max-w-[520px]">
      <p className="text-xl leading-snug text-muted-foreground">
        <b className="font-medium text-foreground">84%</b> use AI coding tools.{' '}
        {tone === '2'
          ? <span className="rounded-md bg-[hsl(var(--brand-deep))] px-1.5 py-0.5 text-[hsl(var(--brand-soft))] dark:bg-[hsl(var(--brand)/.18)] dark:text-[hsl(322_100%_81%)]"><b className="font-semibold">33%</b> trust the output.</span>
          : <><b className="font-semibold text-[hsl(var(--brand-soft))] dark:text-[hsl(322_100%_81%)]">33%</b> trust the output.</>}
      </p>
      <p className="mt-2 text-[15px] text-subtle">{LINE}</p>
    </div>
  )
}

export function TrustViz({ v, tone = null }: { v: string; tone?: string | null }) {
  return v === '1' ? <Bars /> : v === '2' ? <Rings /> : v === '3' ? <Dots /> : <Sentence tone={tone} />
}
