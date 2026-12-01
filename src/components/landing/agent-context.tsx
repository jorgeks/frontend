'use client'

import { createContext, useCallback, useContext, useState } from 'react'

/** Agent clients the product names for the MCP server: /help ("Cursor, Windsurf, Claude Desktop, etc."), dashboard Agents Config ("your AI agent or IDE (like Cursor or Windsurf)"). */
export const AGENTS = ['Cursor', 'Windsurf', 'Claude Desktop'] as const
export type AgentName = (typeof AGENTS)[number]

/**
 * The hero's example (illustrative, not a real customer): a task the agent
 * runs in the IDE. It calls ConFuse first, and each line of the context comes
 * from one source category, in SOURCE_CATEGORIES order (repositories,
 * documentation, conversations, logs), so the source that lights up in the
 * diagram is the one cited. Then it plans, edits and reports back.
 */
export const QUESTION = 'Users get logged out with 401s after 15 minutes. Fix it.'
export const INTRO = 'Context from ConFuse:'
/** item: the pill in that source's card that holds the cited piece (lit when it is read). */
export const ANSWER: { text: string; cite: string; item: string }[] = [
  { text: 'The 15-minute TTL is set in auth/session.ts.', cite: 'auth/session.ts', item: 'GitHub' },
  { text: 'The security policy requires refresh tokens for longer sessions.', cite: 'Security policy', item: '.md' },
  { text: '#security decided not to raise the TTL.', cite: '#security', item: 'Slack' },
  { text: 'The 401s come from clients that don’t refresh.', cite: 'auth-api logs', item: 'AWS' },
]
export const PLAN = 'Plan: keep the 15-min TTL, refresh the token in the API client.'
/** Mid-task the agent needs one more thing and asks ConFuse again (illustrative); the answer comes from repositories. */
export const FOLLOW_UP = {
  query: 'token refresh in other clients',
  text: 'The web app already refreshes on 401 in web/auth/refresh.ts; reuse that flow.',
  cite: 'web/auth/refresh.ts',
  source: 0,
}
/** The change the agent makes (illustrative). */
export const EDIT = { file: 'src/api/client.ts', what: 'refresh on 401 like the web app, retry once', add: 14, del: 2 }
export const CONCLUSION = 'Done. TTL unchanged, as the security policy requires.'

type Ctx = {
  /** Agents the visitor added in the hero, in the order they were added (Cursor is connected to start). */
  selected: number[]
  toggle: (i: number) => void
  /** The agent the live demo shows: the last one added (Cursor if none). */
  focus: number
  setFocus: (i: number) => void
}

const AgentContext = createContext<Ctx>({ selected: [], toggle: () => {}, focus: 0, setFocus: () => {} })

/**
 * The agents the visitor added in the hero diagram (any number). The live
 * demo below reads it to show the focused agent's setup and chat.
 */
export function AgentProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<number[]>([0])
  const [focus, setFocus] = useState(0)
  const toggle = useCallback((i: number) => {
    setSelected((s) => {
      if (s.includes(i)) {
        const rest = s.filter((x) => x !== i)
        setFocus((f) => (f === i ? rest[rest.length - 1] ?? 0 : f))
        return rest
      }
      setFocus(i)
      return [...s, i]
    })
  }, [])
  return <AgentContext.Provider value={{ selected, toggle, focus, setFocus }}>{children}</AgentContext.Provider>
}

export const useAgent = () => useContext(AgentContext)
