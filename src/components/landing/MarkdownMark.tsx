/** The Markdown mark (Dustin Curtis, CC0), drawn in currentColor. */
export function MarkdownMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 208 128" className={className} fill="currentColor" aria-hidden="true">
      <rect x="5" y="5" width="198" height="118" rx="10" fill="none" stroke="currentColor" strokeWidth="10" />
      <path d="M30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0l-30-33h20V30h20v35h20z" />
    </svg>
  )
}
