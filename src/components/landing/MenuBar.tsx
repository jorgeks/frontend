'use client'

import { useEffect, useState } from 'react'
import { BatteryFull, Search, Wifi } from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'

/**
 * A macOS menu bar for the desktops the product windows sit on: the app in
 * front (ConFuse, with its mark where the system logo would be), the usual
 * menus, and the status items with the viewer's own clock on the right.
 */
const MENUS = ['File', 'Edit', 'View', 'Window', 'Help']

function useClock() {
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
    const tick = () => setNow(fmt.format(new Date()).replace(',', ''))
    tick()
    const id = window.setInterval(tick, 15000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

export function MenuBar({ className = '' }: { className?: string }) {
  const now = useClock()
  return (
    <div className={`menubar flex h-7 items-center justify-between px-3 text-[12.5px] sm:px-4 ${className}`} aria-hidden="true">
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        <LogoMark className="h-3.5 w-auto" />
        <span className="font-semibold">ConFuse</span>
        {MENUS.map((m) => (
          <span key={m} className="hidden md:inline">{m}</span>
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:gap-3.5">
        <BatteryFull className="hidden h-4 w-4 sm:block" strokeWidth={1.75} />
        <Wifi className="h-3.5 w-3.5" strokeWidth={2} />
        <Search className="hidden h-3.5 w-3.5 sm:block" strokeWidth={2} />
        <span className="min-w-[8ch] text-right tabular-nums">{now ?? ''}</span>
      </div>
    </div>
  )
}
