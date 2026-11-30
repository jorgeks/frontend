'use client'

import { createContext, useCallback, useContext, useState } from 'react'

/** Agent clients the product names for the MCP server: /help ("Cursor, Windsurf, Claude Desktop, etc."), dashboard Agents Config ("your AI agent or IDE (like Cursor or Windsurf)"). */
export const AGENTS = ['Cursor', 'Windsurf', 'Claude Desktop'] as const
export type AgentName = (typeof AGENTS)[number]

/**
 * The hero's example (illustrative, not a real customer): a question no single
 * source can answer. Each part of the answer comes from one source category,
 * in SOURCE_CATEGORIES order (repositories, documentation, conversations,
 * logs), so the source that lights up in the diagram is the one cited.
 */
export const QUESTION = 'Why is the session token TTL 15 minutes, and can I raise it?'
/** item: the pill in that source's card that holds the cited piece (lit when it is read). */
export const ANSWER: { text: string; cite: string; item: string }[] = [
  { text: 'The 15-minute TTL is set in auth/session.ts.', cite: 'auth/session.ts', item: 'GitHub' },
  { text: 'The security policy caps access tokens at 15 minutes; longer sessions use refresh tokens.', cite: 'Security policy', item: '.md' },
  { text: 'It was cut from 24 hours in #security after a leaked-token incident.', cite: '#security', item: 'Slack' },
  { text: 'The 401 spikes in the auth-api logs since then come from clients that don’t refresh.', cite: 'auth-api logs', item: 'AWS' },
]
export const CONCLUSION = 'So don’t raise it: fix token refresh in the client.'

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
