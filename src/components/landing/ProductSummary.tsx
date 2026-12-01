'use client'

import { Reveal } from './Reveal'
import { featureGroups } from './LandingFeatures'
import { ToolStage } from './FeatureVisuals'
import { LearnMore } from './LearnMore'

/**
 * The landing's short version of the feature catalogue: each group in one
 * line (its own title and subtitle, verbatim) with a link to its Docs page.
 * The agent group keeps the demo's chat as its visual. The full catalogue,
 * with every feature, lives in Docs and on /video (LandingFeatures).
 */
const DOCS: Record<string, string> = {
  sources: '/docs/connecting-sources',
  interfaces: '/docs/ai-agents',
  security: '/docs/security-and-privacy',
}
const byId = (id: string) => featureGroups.find((g) => g.id === id)!

function Head({ id }: { id: string }) {
  const g = byId(id)
  return (
    <>
      <p className="eyebrow mb-3 text-subtle">{g.label}</p>
      <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-4xl">{g.title}</h2>
      <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{g.subtitle}</p>
      <p className="mt-5"><LearnMore href={DOCS[id]} /></p>
    </>
  )
}

export function ProductSummary() {
  return (
    <section id="features" className="relative scroll-mt-20 border-t border-border py-20 md:py-24">
      <div className="container-lg space-y-4 md:space-y-6">
        {/* the agent: what it asks, and what ConFuse hands back */}
        <Reveal className="frame grid items-center gap-8 overflow-hidden p-6 sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:p-12">
          <div><Head id="interfaces" /></div>
          <ToolStage active="structured-context" />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {['sources', 'security'].map((id, i) => (
            <Reveal key={id} delay={i * 90} className="frame p-6 sm:p-8 lg:p-10">
              <Head id={id} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
