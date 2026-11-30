'use client'

import { createContext, useContext, useState } from 'react'

/** Agent clients the product's own help copy names for the MCP server. */
export const AGENTS = ['Cursor', 'Windsurf', 'Claude Desktop'] as const
export type AgentName = (typeof AGENTS)[number]

type Ctx = { agent: number; setAgent: (i: number) => void }

const AgentContext = createContext<Ctx>({ agent: 0, setAgent: () => {} })

/**
 * The agent the visitor picked in the hero diagram. The rest of the landing
 * (live demo) reads it to show that agent's setup and chat.
 */
export function AgentProvider({ children }: { children: React.ReactNode }) {
  const [agent, setAgent] = useState(0)
  return <AgentContext.Provider value={{ agent, setAgent }}>{children}</AgentContext.Provider>
}

export const useAgent = () => useContext(AgentContext)
