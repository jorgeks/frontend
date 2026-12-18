import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'ConFuse - Product demo scenes',
  robots: { index: false, follow: false },
}

export default function VideoLayout({ children }: { children: React.ReactNode }) {
  return children
}
