'use client'

import { useEffect, useState } from "react";
import { Reveal } from "./Reveal";
import { STAGES } from "./FeatureVisuals";

interface Feature {
  id: string;
  title: string;
  description: string;
}

interface FeatureGroup {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  features: Feature[];
}

/**
 * Landing feature catalogue (the full capability list lives here; the former
 * standalone /features route now anchors to this section). The Intelligence
 * Layer renders right after the hero's zoom, inside the mark (InsideConFuse).
 */
const listed = () => featureGroups.filter((g) => g.id !== 'intelligence')
export const featureGroups: FeatureGroup[] = [
  {
    id: "sources",
    label: "Sources & Ingestion",
    title: "Connect everything.",
    subtitle: "Repositories, documentation, and logs flow into one knowledge layer.",
    features: [
      {
        id: "multi-source",
        title: "Multi-Source Connection",
        description:
          "Connect repositories (GitHub, GitLab, Bitbucket), documentation, and logs natively. Combine code and knowledge into a single source of truth.",
      },
      {
        id: "real-time-sync",
        title: "Real-Time Sync",
        description:
          "Webhook-driven updates and an event pipeline keep your indexed context current the moment code, docs, or logs change.",
      },
      {
        id: "conversation-sources",
        title: "Conversation Sources",
        description:
          "Index chat-platform conversations alongside code and docs, so design decisions and Q&A stay searchable.",
      },
      {
        id: "format-support",
        title: "Broad Format Support",
        description:
          "Source code, Markdown, rich documents, and web pages are parsed, chunked at natural boundaries, and indexed automatically.",
      },
      {
        id: "pipeline",
        title: "Event-Driven Pipeline",
        description:
          "Ingestion, chunking, embedding, and graph writes run as a streaming pipeline with automatic retries and a dead-letter queue.",
      },
      {
        id: "source-deletion",
        title: "Source Deletion",
        description:
          "Remove a source and everything derived from it — chunks, embeddings, and graph nodes — leaves the knowledge base. No orphaned context.",
      },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence Layer",
    title: "Understand everything.",
    subtitle: "Structure and meaning, extracted and fused at query time.",
    features: [
      {
        id: "knowledge-graph",
        title: "Knowledge Graph",
        description:
          "Automatic relationship discovery and entity linking turn flat chunks into a navigable graph of your system.",
      },
      {
        id: "embeddings",
        title: "Smart Embeddings",
        description:
          "Every chunk is embedded into a high-dimensional vector index for semantic search and similarity matching.",
      },
      {
        id: "hybrid-retrieval",
        title: "Hybrid Retrieval",
        description:
          "Vector search and deep graph traversal are fused per query, so answers balance meaning with structure.",
      },
      {
        id: "cross-source-links",
        title: "Cross-Source Link Discovery",
        description:
          "Semantic relationships between chunks from different sources are detected and stored alongside same-source structure.",
      },
      {
        id: "context-capsules",
        title: "Context Capsules",
        description:
          "Each query returns an assembled, scoped context pack with sources cited — ready for humans or agents.",
      },
      {
        id: "temporal-links",
        title: "Temporal Dependency Links",
        description:
          "Dependency edges carry time: changes link to the decisions and versions around them, so context has history, not just structure.",
      },
    ],
  },
  {
    id: "interfaces",
    label: "Agent Interface",
    title: "Ask anything. Your agent calls a tool.",
    subtitle: "ConFuse is built for coding agents: one tool call returns grounded, permission-scoped context.",
    features: [
      {
        id: "agent-tool-call",
        title: "One Tool Call, Full Context",
        description:
          "Your AI agent calls a single tool and gets grounded, permission-scoped context — no bespoke retrieval code, no vector-store wiring.",
      },
      {
        id: "mcp-server",
        title: "MCP Server for AI Agents",
        description:
          "Agents connect over the Model Context Protocol and call a single get_context tool grounded in your workspace data.",
      },
      {
        id: "grounded-answers",
        title: "Answers With Receipts",
        description:
          "Every result cites the exact chunks it came from, so agents show provenance instead of guessing.",
      },
      {
        id: "multi-domain",
        title: "Code & Docs Together",
        description:
          "One call spans code, documentation, conversations, and logs — the agent gets the whole picture without stitching sources together.",
      },
      {
        id: "graph-traversal",
        title: "Graph Traversal",
        description:
          "Agents follow relationships across the knowledge graph to answer multi-hop questions that similarity search alone cannot.",
      },
      {
        id: "structured-context",
        title: "Structured Context",
        description:
          "Results come back typed and structured — chunks, entities, and relationships — so agents can reason over them directly.",
      },
    ],
  },
  {
    id: "security",
    label: "Security & Scale",
    title: "Secure and scale.",
    subtitle: "Governance, quotas, and speed that hold up under real load.",
    features: [
      {
        id: "granular-security",
        title: "Granular Security",
        description:
          "Row-level security and explicit scoping. Authorized agents only access what they are explicitly permitted to see.",
      },
      {
        id: "team-collaboration",
        title: "Team Collaboration",
        description:
          "Shared workspaces with role-based access and read-only seats for stakeholders who just need visibility.",
      },
      {
        id: "low-latency",
        title: "Low-Latency Retrieval",
        description:
          "Optimized vector search paired with deep graph traversal serves complex multi-hop queries in milliseconds.",
      },
      {
        id: "observability",
        title: "Full Observability",
        description:
          "Structured logs with correlation IDs across every service make each request traceable end to end.",
      },
      {
        id: "enterprise-controls",
        title: "Enterprise Controls",
        description:
          "SAML/SSO, custom VPC/IP isolation, and dedicated SLA options for high-scale, compliance-sensitive deployments.",
      },
      {
        id: "no-training",
        title: "No-Training Guarantee",
        description:
          "Your code and documents are never used to train models — encrypted in transit and at rest, always.",
      },
    ],
  },
];

/**
 * Each group is one macOS-style window: a sidebar lists the six features,
 * the pane shows the selected one and its stage visual changes state with it
 * (ratel.sh pattern: the information is explored, not read). A sticky step
 * bar tracks which group is on screen. Copy is unchanged.
 */
function FeatureExplorer({ group, index }: { group: FeatureGroup; index: number }) {
  const [active, setActive] = useState(group.features[0].id)
  const Stage = STAGES[group.id]
  const feature = group.features.find((f) => f.id === active) ?? group.features[0]
  const tabsId = `tabs-${group.id}`

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = group.features.length
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i - 1 + n) % n : -1
    if (next < 0) return
    e.preventDefault()
    setActive(group.features[next].id)
    document.getElementById(`${tabsId}-${group.features[next].id}`)?.focus()
  }

  return (
    <div className="frame overflow-hidden">
      <div className="window-bar bg-card/70">
        <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
        <span className="flex-1 text-center text-[13px] text-muted-foreground">
          <span className="font-mono text-subtle">0{index + 1}</span> {group.label}
        </span>
        <span className="hidden w-[52px] sm:block" aria-hidden="true" />
      </div>
      <div className="grid md:grid-cols-[260px_minmax(0,1fr)]">
        {/* sidebar */}
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={group.label}
          className="flex gap-1 overflow-x-auto border-b border-border bg-muted/70 p-2 md:flex-col md:overflow-visible md:border-b-0 md:border-r md:p-3"
        >
          {group.features.map((f, i) => (
            <button
              key={f.id}
              id={`${tabsId}-${f.id}`}
              role="tab"
              type="button"
              aria-selected={f.id === active}
              aria-controls={`${tabsId}-panel`}
              tabIndex={f.id === active ? 0 : -1}
              onClick={() => setActive(f.id)}
              onKeyDown={(e) => onKey(e, i)}
              data-testid={`feature-${f.id}`}
              className="side-item shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-left text-[14px] md:whitespace-normal"
            >
              {f.title}
            </button>
          ))}
        </div>
        {/* pane */}
        <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${active}`} className="min-w-0 p-5 sm:p-8">
          <div key={active} className="stage-in">
            <h3 className="mb-2 text-xl tracking-[-0.01em]">{feature.title}</h3>
            <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground">{feature.description}</p>
          </div>
          <div className="mt-6">
            <Stage active={active} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Sticky step bar: which group is on screen, click to jump. */
function StepBar() {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    const els = listed().map((g) => document.getElementById(`feature-group-${g.id}`))
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setCurrent(els.indexOf(e.target as HTMLElement))
        })
      },
      { rootMargin: '-45% 0px -50% 0px' }
    )
    els.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <nav aria-label="Feature groups" className="sticky top-14 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
      <ol className="container-lg flex gap-6 overflow-x-auto py-3 text-[15px]">
        {listed().map((g, i) => (
          <li key={g.id} className="shrink-0">
            <a
              href={`#feature-group-${g.id}`}
              className="step-link inline-flex items-center gap-2"
              aria-current={i === current ? 'step' : undefined}
            >
              <span className="font-mono text-xs">0{i + 1}</span>
              {g.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function LandingFeatures() {
  return (
    <div id="features" data-testid="features-section" className="scroll-mt-8 border-t border-border">
      <StepBar />
      {listed().map((group, gi) => (
        <section
          key={group.id}
          id={`feature-group-${group.id}`}
          data-testid={`feature-group-${group.id}`}
          className="relative scroll-mt-28 py-16 md:py-20"
        >
          <div className="container-lg">
            <Reveal className="mb-8 grid gap-4 md:mb-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-16">
              <h2 className="text-3xl font-normal leading-[1.15] tracking-[-0.02em] md:text-4xl">
                <span className="sr-only">{group.label}: </span>
                {group.title}
              </h2>
              <p className="max-w-md text-lg leading-relaxed text-muted-foreground">{group.subtitle}</p>
            </Reveal>
            <Reveal delay={120}>
              <FeatureExplorer group={group} index={gi} />
            </Reveal>
          </div>
        </section>
      ))}
    </div>
  );
}
