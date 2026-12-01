'use client'

import Link from 'next/link'
import { Logo } from '@/components/brand/Logo'

/**
 * Site footer for the public landing surface.
 *
 * Column layout on the shared design system: hairline `border-border`,
 * `.container-lg` width, eyebrow labels with the brand dot, no glows.
 */

type FooterLink = { href: string; label: string; testId?: string }

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Product',
    links: [
      { href: '/#features', label: 'Features', testId: 'footer-features' },
      { href: '/pricing', label: 'Pricing', testId: 'footer-pricing' },
      { href: '/changelog', label: 'Changelog', testId: 'footer-changelog' },
      { href: '/status', label: 'Status', testId: 'footer-status' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { href: '/docs', label: 'Documentation', testId: 'footer-docs' },
      { href: '/blog', label: 'Blog', testId: 'footer-blog' },
      { href: '/help', label: 'Help', testId: 'footer-help' },
      { href: '/community', label: 'Community', testId: 'footer-community' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About', testId: 'footer-about' },
      { href: '/careers', label: 'Careers', testId: 'footer-careers' },
      { href: '/security', label: 'Security', testId: 'footer-security' },
      { href: '/contact', label: 'Contact', testId: 'footer-contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy', testId: 'footer-privacy' },
      { href: '/terms', label: 'Terms', testId: 'footer-terms' },
      { href: '/cookies', label: 'Cookies', testId: 'footer-cookies' },
    ],
  },
]

type Variant = 'a'

/** Brand, links and copyright as one block; the colours come from the variant's CSS variables. */
function FooterBody() {
  return (
    <div className="ft-body fit-k">
      <div className="ft-brand">
        <Link href="/" className="ft-home inline-flex items-center rounded-sm" data-testid="footer-brand">
          <Logo markClassName="h-7 text-[color:var(--ft-ink)]" wordClassName="text-2xl text-[color:var(--ft-ink)]" />
        </Link>
        <p className="mt-3 text-[15px] leading-relaxed">Context Layer for coding agents</p>
      </div>
      <nav className="ft-nav" data-testid="footer-links" aria-label="Footer">
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="ft-title text-[13px] font-medium">{col.title}</p>
            <ul className="mt-2 flex flex-col sm:mt-3 sm:gap-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="ft-link inline-flex min-h-11 items-center text-sm sm:min-h-0 sm:py-1" data-testid={l.testId}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="ft-copy text-[13px]" data-testid="footer-copyright">
        © {new Date().getFullYear()} ConFuse. All rights reserved.
      </p>
    </div>
  )
}

/** Brand, links and wordmark on one panel. */
function UnifiedFooter({ variant }: { variant: Variant }) {
  const word = <div aria-hidden="true" className="ft-wordbox"><div className="ft-word">ConFuse</div></div>
  return (
    <footer className="ft" data-variant={variant} data-testid="footer">
      <div className="ft-panel">
        <FooterBody />
        {word}
      </div>
    </footer>
  )
}

/** Site footer: one light panel lit like a sunrise (the Dune palette of the problem scene). */
export function Footer() {
  return <UnifiedFooter variant="a" />
}

