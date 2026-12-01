'use client'

import { Reveal } from "./Reveal";
import { CHAPTERS } from "./LiveDemo";
import { LearnMore } from "./LearnMore";
import { ProblemGlyph, type GlyphKind } from "./ProblemGlyph";

const PROBLEMS = [
  {
    glyph: "scattered" as GlyphKind,
    title: "Knowledge is scattered",
    body: "A bit in the repos. A bit in the docs. The rest buried in chat threads and log streams. Nobody has the whole picture.",
  },
  {
    glyph: "guess" as GlyphKind,
    title: "AI that guesses",
    body: "Assistants answer without your context — confidently, and often wrong. Trust erodes with every made-up detail.",
  },
  {
    glyph: "weeks" as GlyphKind,
    title: "Onboarding takes weeks",
    body: "The 'why' behind the code lives in people's heads. New teammates re-ask the same questions in every channel.",
  },
  {
    glyph: "stale" as GlyphKind,
    title: "Answers go stale",
    body: "The moment code changes, every doc and every cached answer drifts out of date. Nobody knows what's still true.",
  },
];


/** Section heading: eyebrow, H2 and lede, centred in the 768px column. */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  className = "mb-14 md:mb-16",
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={`max-w-3xl text-left md:mx-auto md:text-center ${className}`}>
      <p className="eyebrow mb-5 text-subtle">{eyebrow}</p>
      <h2 className="mb-5 text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-[2.75rem]">{title}</h2>
      {lede && <p className="text-lg leading-relaxed text-muted-foreground">{lede}</p>}
    </Reveal>
  );
}

export function ProblemSolutionSection() {
  return (
    <>
      {/* ── The problem ── */}
      <section className="relative py-20 md:py-24">
        <div className="container-lg">
          <SectionHeading
            eyebrow="The problem"
            title={<>Your knowledge is everywhere.<br />And that means it&apos;s nowhere.</>}
          />

          {/* one frame split by hairlines; each problem drawn as a 7x7 cell field */}
          <Reveal plain className="frame grid overflow-hidden sm:grid-cols-2 xl:grid-cols-4">
            {PROBLEMS.map((problem, index) => (
              <Reveal
                key={problem.title}
                delay={index * 90}
                className="cell-hover border-border p-7 [&:not(:first-child)]:border-t sm:[&:nth-child(2)]:border-l sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(4)]:border-l xl:border-t-0 xl:[&:not(:first-child)]:border-l xl:[&:not(:first-child)]:border-t-0"
              >
                <ProblemGlyph kind={problem.glyph} />
                <h3 className="mt-6 font-sans text-[17px] font-normal tracking-[-0.01em]">{problem.title}</h3>
              </Reveal>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ── The solution ── */}
      <section className="relative border-t border-border py-20 md:py-24">
        <div className="container-lg">
          <SectionHeading
            eyebrow="The solution"
            title={<>One place that actually<br />knows your stack.</>}
            lede={<>ConFuse turns the sprawl into a single, always-current context
                layer — and delivers it wherever questions get asked.</>}
          />

          {/* live demo: the product walkthrough, Connect → Unify → Ask */}
          {/* the three steps on a soft tinted stage; the full dashboard walkthrough lives in Docs (Getting Started) and /video */}
          <Reveal className="scroll-mt-24">
            <div className="solution-stage rounded-[24px] p-3 sm:p-6 md:rounded-[32px] md:p-10 lg:p-12">
              <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
                {CHAPTERS.map((c, i) => (
                  <li key={c.title} className="rounded-[16px] border border-border bg-card p-6 shadow-card md:p-7">
                    <span className="font-mono text-[2.25rem] leading-none tracking-[-0.04em] text-foreground/85">0{i + 1}</span>
                    <h3 className="mt-6 font-sans text-[19px] font-normal tracking-[-0.01em]">{c.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-center md:mt-8"><LearnMore href="/docs/getting-started" /></p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
