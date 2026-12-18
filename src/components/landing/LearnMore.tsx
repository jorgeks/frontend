import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

/** The quiet link from a landing summary to the full detail in Docs. */
export function LearnMore({ href, label = 'Learn more' }: { href: string; label?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-1.5 text-sm text-foreground underline-offset-4 hover:underline">
      {label}
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}
