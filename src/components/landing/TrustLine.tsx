/** Deck v9's trust gap, in one line: the gap itself in brand magenta. */
export function TrustLine() {
  return (
    <div className="max-w-[520px]">
      <p className="text-xl leading-snug text-muted-foreground">
        <b className="font-medium text-foreground">84%</b> use AI coding tools.{' '}
        <b className="font-semibold text-[hsl(var(--brand-soft))] dark:text-[hsl(322_100%_81%)]">33%</b> trust the output.
      </p>
      <p className="mt-2 text-[15px] text-subtle">A trust gap better models won&apos;t fix.</p>
    </div>
  )
}
