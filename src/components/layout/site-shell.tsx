import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'

/** Navbar + footer around the info pages (about, help, legal…), so none is a dead end on mobile. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar showUserMenu={false} showAuth={false} />
      {children}
      <Footer />
    </>
  )
}
