'use client'

import { createContext, useCallback, useContext, useState } from 'react'

/** Agent clients the product's own help copy names for the MCP server. */
export const AGENTS = ['Cursor', 'Windsurf', 'Claude Desktop'] as const
export type AgentName = (typeof AGENTS)[number]

/** The walkthrough's use case: the question asked, and the source it cites. */
export const QUESTION = 'How does authentication work in dealmate-auth-api?'
export const QUESTION_SOURCE = 'Skyto-inc/dealmate-auth-api'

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
