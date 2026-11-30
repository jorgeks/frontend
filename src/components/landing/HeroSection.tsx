'use client'

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronRight, Play } from "lucide-react";
import { useAuth } from '@/contexts/auth';
import { DemoModal } from "./DemoModal";
import { ContextFlow } from "./ContextFlow";
import { ZoomInto } from "./ZoomInto";
import { InsideConFuse } from "./InsideConFuse";
import { INTEGRATIONS, iconTone } from "./integrations";
import { LogoMark } from "@/components/brand/Logo";

/**
 * Hero: headline on the left, pitch and CTAs on the right, then the
 * interactive product scene (sources -> ConFuse -> agents) as the visual,
 * and the integrations marquee. Copy is unchanged; only layout and motion.
 */
export function HeroSection() {
  const { isAuthenticated } = useAuth();
  const [isDemoOpen, setIsDemoOpen] = useState(false);

  const handleGetStarted = () => {
    window.location.href = isAuthenticated ? '/dashboard' : '/auth/login';
  };

  return (
    <section className="relative overflow-x-clip border-b border-border">
      <div className="container-lg relative pt-6 md:pt-16 lg:pt-16">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
          {/* copy */}
          <div className="flex min-w-0 max-w-full flex-col items-start text-left">
            <a
              href="#features"
              className="rise group inline-flex max-w-full items-center gap-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <span className="shrink-0 whitespace-nowrap font-mono text-[12px] text-subtle">Now live</span>
              <span className="hidden h-3.5 w-px shrink-0 bg-border min-[420px]:block" aria-hidden="true" />
              <span className="hidden min-w-0 truncate text-foreground min-[420px]:inline">The Context Layer for coding agents is here</span>
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
            </a>

            <h1
              className="rise mt-6 font-display text-[2.4rem] font-normal leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.4rem] xl:text-[4rem]"
              style={{ ['--d' as string]: '80ms' }}
            >
              ConFuse: Context Layer for{' '}
              <span className="hero-accent relative inline-block whitespace-nowrap pr-[0.05em] font-serif italic tracking-[-0.01em]">
                coding agents
                {/* an ink thread from the brain underlines the words, drawn once on load */}
                <svg className="hero-thread pointer-events-none absolute -bottom-[0.16em] left-0 h-[0.3em] w-[calc(100%+0.35em)] overflow-visible" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 34 C 120 20, 220 46, 330 30 S 520 18, 590 30" pathLength={1} className="hero-thread-main" />
                  <path d="M2 34 C 120 20, 220 46, 300 34" pathLength={1} className="hero-thread-fine" />
                </svg>
                <LogoMark className="hero-thread-mark pointer-events-none absolute -bottom-[0.42em] -right-[0.62em] h-[0.5em] w-auto text-foreground" />
              </span>.
            </h1>
          </div>

          <div className="flex min-w-0 flex-col items-start lg:pb-2">
            <h2
              className="rise font-sans text-base font-normal sm:text-lg tracking-[-0.01em] text-foreground md:text-xl"
              style={{ ['--d' as string]: '180ms' }}
            >
              Stop hunting for context. Start shipping with it.
            </h2>
            <p
              className="rise mt-3 max-w-[560px] text-[15px] leading-relaxed sm:text-base text-muted-foreground md:text-[17px]"
              style={{ ['--d' as string]: '260ms' }}
            >
              Your repositories, documentation, conversations, and logs — connected
              in one living context layer. Every answer, for every teammate and every
              AI agent, is grounded in what your team actually knows.
            </p>

            <div
              className="rise mt-6 flex w-full flex-col gap-2.5 sm:mt-8 sm:gap-3 sm:w-auto sm:flex-row"
              style={{ ['--d' as string]: '340ms' }}
            >
              <Button size="lg" variant="secondary" className="group" onClick={handleGetStarted}>
                Get Started Free
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => setIsDemoOpen(true)}>
                <Play className="h-4 w-4" />
                Watch Demo
              </Button>
            </div>

          </div>
        </div>

        {/* product scene: the interactive diagram is the hero visual */}
        <div className="mt-10 md:mt-14">
          {/* the zoom lands on the mark, and the Intelligence Layer builds around it */}
          <ZoomInto end={<InsideConFuse />}>
            <ContextFlow />
          </ZoomInto>
        </div>

        {/* integrations marquee */}
        <div className="mt-12 pb-12 md:mt-16 md:pb-14">
          <p className="mb-6 text-center text-sm text-muted-foreground">
            Integrations
          </p>
          <div className="marquee overflow-hidden" aria-label="Integrations">
            <ul className="marquee-track flex w-max gap-12 pr-12">
              {[...INTEGRATIONS, ...INTEGRATIONS].map((logo, i) => (
                <li
                  key={`${logo.name}-${i}`}
                  aria-hidden={i >= INTEGRATIONS.length ? true : undefined}
                  className="flex items-center gap-3 text-[15px] font-medium text-muted-foreground opacity-70 grayscale transition duration-200 hover:opacity-100 hover:grayscale-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.src} alt="" className={`h-6 w-6 object-contain ${iconTone(logo.src)}`} loading="lazy" />
                  {logo.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <DemoModal
        isOpen={isDemoOpen}
        onClose={() => setIsDemoOpen(false)}
      />
    </section>
  );
}
