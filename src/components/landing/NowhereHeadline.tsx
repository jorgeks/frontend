'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * "Your context is everywhere" turned into "nowhere" on one line: a small stacked pair,
 * light grey "every" over bold "no", set right against "where.". When the headline enters the
 * viewport "every" lifts into place and "no" rises in under it.
 */
export function NowhereHeadline({ on }: { on: boolean }) {
  const [seen, setSeen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 1 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <span ref={ref} className="nw whitespace-nowrap" data-on={seen && on}>
      <span aria-hidden="true">
        Your context is{' '}
        <span className="nw-stack"><span className="nw-s-top">every</span><span className="nw-s-bot">no</span></span>
        where.
      </span>
      <span className="sr-only">Your context is everywhere. Your context is nowhere.</span>
    </span>
  )
}
