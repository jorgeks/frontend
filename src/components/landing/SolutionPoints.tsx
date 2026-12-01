import { Clock, FileText, GitBranch, Server, SquareTerminal, Users } from 'lucide-react'

/** Deck v9, "What makes us different": what ConFuse covers without asking you to move platforms. */
const COVERS = [
  { label: 'Code', Icon: GitBranch },
  { label: 'Docs', Icon: FileText },
  { label: 'Team', Icon: Users },
  { label: 'Logs', Icon: SquareTerminal },
  { label: 'Still true?', Icon: Clock },
  { label: 'Servers', Icon: Server },
]

/** The solution's two ideas from the deck: the temporal graph, then a tool that keeps your ecosystem. */
export function SolutionPoints({ step }: { step: number }) {
  return (
    <div className="mt-7 space-y-6">
      <p className="story-row max-w-[520px] text-xl leading-snug text-muted-foreground" data-on={step >= 0}>
        A graph finds relationships.{' '}
        <span className="text-[hsl(var(--brand-soft))] dark:text-[hsl(322_100%_81%)]">Only a temporal graph knows which ones are still true.</span>
      </p>
      <div className="story-row max-w-[520px]" data-on={step >= 1}>
        <p className="text-[15px] text-muted-foreground">Everyone builds a platform. <span className="text-foreground">We build a tool.</span></p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px]">
          <span className="rounded-full bg-foreground/[.05] px-3 py-1 text-subtle line-through decoration-foreground/30 dark:bg-foreground/10">&ldquo;Use my platform.&rdquo;</span>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-foreground shadow-sm">&ldquo;Keep your ecosystem.&rdquo;</span>
        </div>
        <ul className="mt-4 grid grid-cols-6 gap-1.5">
          {COVERS.map(({ label, Icon }) => (
            <li key={label} className="flex flex-col items-center gap-1.5 rounded-[10px] bg-foreground/[.035] px-1 py-2.5 text-center dark:bg-foreground/[.07]">
              <Icon className={`h-4 w-4 ${label === 'Still true?' ? 'text-[hsl(var(--brand-soft))] dark:text-[hsl(322_100%_81%)]' : 'text-foreground/70'}`} aria-hidden="true" />
              <span className="text-[11.5px] leading-tight text-muted-foreground">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
