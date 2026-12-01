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
import { HeroThread } from "./HeroThread";
import { LogoMark } from "@/components/brand/Logo";

/** Copies of the logo set per half of the marquee track (one set is ~820px), so each half is wider than the screen. */
const MARQUEE_COPIES = 3

/**
 * Hero: centred headline, pitch and CTAs over a faint watermark of the mark, then the
 * interactive product scene (sources -> ConFuse -> agents) as the visual,
 * and the integrations marquee. Copy is unchanged; only layout and motion.
 */
export function HeroSection() {
  const { isAuthenticated } = useAuth();
  const [isDemoOpen, setIsDemoOpen] = useState(false);

  const handleGetStarted = () => {
    window.location.href = isAuthenticated ? '/dashboard' : '/auth/login';
  };

  // The badge leads to the live demo window, centred below the navbar and fully in view.
  const toDemo = (e: React.MouseEvent) => {
    const el = document.getElementById('live-demo')
    if (!el) return
    e.preventDefault()
    const r = el.getBoundingClientRect()
    const top = Math.max(64, (window.innerHeight - r.height) / 2)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: Math.max(0, Math.floor(window.scrollY + r.top - top)), behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section className="relative overflow-x-clip border-b border-border">
      {/* the mark as a faint watermark behind the copy */}
      <div aria-hidden="true" className="hero-watermark pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden md:h-[900px]">
        <LogoMark className="absolute left-1/2 top-[-30px] h-auto w-[760px] -translate-x-[46%] text-foreground opacity-[0.04] dark:opacity-[0.03] md:top-[-60px] md:w-[1250px]" />
      </div>

      <div className="container-lg relative pt-10 md:pt-20 lg:pt-24">
        <div className="relative flex flex-col items-center text-center">
          <a
            href="#live-demo"
            onClick={toDemo}
            className="rise group inline-flex max-w-full items-center gap-3 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            <span className="shrink-0 whitespace-nowrap font-mono text-[12px] text-subtle">Now live</span>
            <span className="hidden h-3.5 w-px shrink-0 bg-border min-[420px]:block" aria-hidden="true" />
            <span className="hidden min-w-0 truncate text-foreground min-[420px]:inline">The Context Layer for coding agents is here</span>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </a>

          <h1
            className="rise mt-7 font-display max-sm:pr-8 text-[2.4rem] font-normal leading-[1.04] tracking-[-0.03em] text-foreground sm:text-[3.4rem] lg:text-[4.5rem] xl:text-[5.6rem] xl:tracking-[-0.035em]"
            style={{ ['--d' as string]: '80ms' }}
          >
            <span className="font-bold tracking-[-0.03em]">ConFuse:</span> Context Layer{' '}<br className="hidden sm:inline" />for{' '}
            <span className="hero-accent relative inline-block whitespace-nowrap pr-[0.05em] font-serif italic tracking-[-0.01em]">
              coding agents
              {/* an ink thread underlines the words and runs into the brain, drawn once on load */}
              <HeroThread />
            </span>.
          </h1>

          <h2
            className="rise mt-8 font-sans text-base font-normal tracking-[-0.01em] text-foreground sm:text-lg md:mt-10 md:text-xl"
            style={{ ['--d' as string]: '180ms' }}
          >
            Stop babysitting your agents. Stop re-explaining.
          </h2>
          <p
            className="rise mt-3 max-w-[600px] text-[15px] leading-relaxed text-muted-foreground sm:text-base md:text-[17px]"
            style={{ ['--d' as string]: '260ms' }}
          >
            Your repositories, docs, conversations and logs, connected in one
            living context layer. Every teammate and every agent understands
            what&apos;s true now, and what used to be.
          </p>

          <div
            className="rise mt-7 flex w-full flex-col gap-2.5 sm:mt-8 sm:w-auto sm:flex-row sm:gap-3"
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

        {/* product scene: the interactive diagram is the hero visual */}
        <div className="mt-12 md:mt-20">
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
          {/* full-bleed strip; each half repeats the set so it is wider than any screen, and -50% loops seamlessly */}
          <div className="marquee relative left-1/2 w-screen -translate-x-1/2 overflow-hidden" aria-label="Integrations">
            <ul className="marquee-track flex w-max gap-12 pr-12">
              {Array.from({ length: MARQUEE_COPIES * 2 }, () => INTEGRATIONS).flat().map((logo, i) => (
                <li
                  key={`${logo.name}-${i}`}
                  aria-hidden={i >= INTEGRATIONS.length ? true : undefined}
                  className="flex items-center gap-3 text-[15px] font-medium text-muted-foreground opacity-70 grayscale transition duration-200 hover:opacity-100 hover:grayscale-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.src} alt="" className={`h-6 w-6 object-contain ${iconTone(logo.src)}`} />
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
