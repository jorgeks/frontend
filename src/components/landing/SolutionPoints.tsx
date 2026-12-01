/** The solution's line from deck v9: the temporal graph. */
export function SolutionPoints({ step }: { step: number }) {
  return (
    <p className="story-row mt-8 max-w-[540px] text-xl leading-snug text-muted-foreground" data-on={step >= 0}>
      A graph finds relationships.<br />
      <span className="text-foreground">Only a temporal graph knows which ones are still true.</span>
    </p>
  )
}
