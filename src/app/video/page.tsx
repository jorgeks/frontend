'use client'

import { AgentProvider } from '@/components/landing/agent-context'
import { ContextFlow } from '@/components/landing/ContextFlow'
import { InsideConFuse } from '@/components/landing/InsideConFuse'
import { LiveDemo } from '@/components/landing/LiveDemo'
import { LandingFeatures } from '@/components/landing/LandingFeatures'

/**
 * Product visuals kept intact for the product demo video (/video, not indexed).
 * They render exactly as on the landing, so anything that later leaves the
 * landing still lives here, one scene per block, ready to record.
 */
const SCENES = [
  { id: 'connect-agent', title: 'Connect your agent and ask', node: <ContextFlow /> },
  { id: 'intelligence', title: 'Inside ConFuse', node: <InsideConFuse /> },
  { id: 'walkthrough', title: 'Dashboard walkthrough', node: <LiveDemo /> },
]

export default function VideoScenes() {
  return (
    <div className="landing min-h-screen bg-background text-foreground">
      <AgentProvider>
        <nav className="container-lg flex flex-wrap gap-4 py-6 text-sm text-muted-foreground">
          {[...SCENES.map((s) => ({ id: s.id, title: s.title })), { id: 'features', title: 'Feature groups' }].map((s) => (
            <a key={s.id} href={`#${s.id}`} className="hover:text-foreground">{s.title}</a>
          ))}
        </nav>
        <main>
          {SCENES.map((s) => (
            <section key={s.id} id={s.id} className="flex min-h-screen scroll-mt-0 flex-col justify-center border-t border-border py-16">
              <div className="container-lg">{s.node}</div>
            </section>
          ))}
          <section id="features" className="border-t border-border">
            <LandingFeatures />
          </section>
        </main>
      </AgentProvider>
    </div>
  )
}
