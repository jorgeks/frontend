import type { ComponentType } from 'react'
import { GitBranch, FileText, FileType, Globe, MessageSquare, MessagesSquare, Terminal, type LucideIcon } from 'lucide-react'
import { MarkdownMark } from './MarkdownMark'

/**
 * What ConFuse unifies, by category, exactly as the public site describes it:
 * - Repositories: GitHub, GitLab, Bitbucket (feature copy, /help, /changelog 0.3.0)
 * - Documents: PDF, DOCX, Markdown (/changelog 0.3.0) and web pages (/changelog 0.2.0, /docs/connecting-sources)
 * - Conversations: chat-platform conversations (feature copy); Slack is the one named (/llms.txt)
 * - Logs: cloud logs streamed via Kafka from AWS, GCP and Azure (/changelog 0.4.0)
 *   Cloud logos: devicon 2.18 (MIT), the providers' official marks.
 */
/** iconDark: variant for the dark theme when the logo has dark ink (AWS). */
/** glyph: line icon for generic formats that have no brand logo. */
export type SourceItem = { label: string; icon?: string; iconDark?: string; glyph?: ComponentType<{ className?: string }> }
export type SourceCategory = { id: 'repo' | 'docs' | 'chat' | 'logs'; name: string; icon: LucideIcon; items: SourceItem[] }

export const SOURCE_CATEGORIES: SourceCategory[] = [
  {
    id: 'repo',
    name: 'Repositories',
    icon: GitBranch,
    items: [
      { label: 'GitHub', icon: '/integrations/github.png' },
      { label: 'GitLab', icon: '/integrations/gitlab.png' },
      { label: 'Bitbucket', icon: '/integrations/bitbucket.png' },
    ],
  },
  {
    id: 'docs',
    name: 'Documentation',
    icon: FileText,
    items: [
      { label: 'PDF', glyph: FileText },
      { label: 'DOCX', glyph: FileType },
      { label: 'Markdown', glyph: MarkdownMark },
      { label: 'Web pages', glyph: Globe },
    ],
  },
  {
    id: 'chat',
    name: 'Conversations',
    icon: MessageSquare,
    items: [{ label: 'Slack', icon: '/integrations/slack.png' }, { label: 'Chat threads', glyph: MessagesSquare }],
  },
  {
    id: 'logs',
    name: 'Logs',
    icon: Terminal,
    items: [
      { label: 'AWS', icon: '/integrations/aws.svg', iconDark: '/integrations/aws-dark.svg' },
      { label: 'GCP', icon: '/integrations/gcp.svg' },
      { label: 'Azure', icon: '/integrations/azure.svg' },
    ],
  },
]

/** Integrations named on the public site, for the marquee. */
export const INTEGRATIONS = [
  { src: '/integrations/github.png', name: 'GitHub' },
  { src: '/integrations/gitlab.png', name: 'GitLab' },
  { src: '/integrations/bitbucket.png', name: 'Bitbucket' },
  { src: '/integrations/notion.png', name: 'Notion' },
  { src: '/integrations/google-drive.png', name: 'Google Drive' },
  { src: '/integrations/slack.png', name: 'Slack' },
] as const

/** White-on-transparent logos: drawn dark on the light theme, as-is on dark. */
export const iconTone = (src: string) =>
  /\/(github|notion)\.png$/.test(src) ? 'invert dark:invert-0' : ''
