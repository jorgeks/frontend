'use client'

import { useLayoutEffect, useRef, useState } from 'react'

/**
 * "Your context is everywhere." → "Your context is nowhere." on one line. While the trust stat is
 * on screen the line reads "everywhere"; when the stat gives way to the numbered list, "every" lifts
 * out, "no" rises into its place and "where." slides left to close the gap. Reverses on scroll back.
 */
export function NowhereHeadline({ swapped }: { swapped: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  const [w, setW] = useState<{ every: number; no: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = box.current
      if (!el) return
      const every = (el.querySelector('.nw-every') as HTMLElement).offsetWidth
      const no = (el.querySelector('.nw-no') as HTMLElement).offsetWidth
      setW({ every, no })
    }
    measure()
    document.fonts?.ready.then(measure)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  return (
    <span className="nw whitespace-nowrap" data-swap={swapped}>
      <span aria-hidden="true">
        Your context is{' '}
        <span ref={box} className="nw-word" style={w ? { width: swapped ? w.no : w.every } : undefined}>
          <span className="nw-every">every</span>
          <span className="nw-no">no</span>
        </span>
        where.
      </span>
      <span className="sr-only">Your context is {swapped ? 'nowhere' : 'everywhere'}.</span>
    </span>
  )
}
