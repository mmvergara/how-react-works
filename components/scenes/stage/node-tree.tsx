import type { ReactNode } from "react"

import { CONNECTOR_SETTLE_MS } from "@/lib/stage/timeline"
import { TREE_STAGGER_MS, enteringNodes, type TreeLayout } from "@/lib/stage/tree"
import { cn } from "@/lib/utils"

import { delay, stageStyles } from "./stage"
import styles from "./node-tree.module.css"

export type NodeMark = {
  /** `focus` rings the node; `faded` steps it back. */
  tone?: "focus" | "faded"
  /** A short label pinned under the node. */
  badge?: ReactNode
  /** When the tone and badge show. Without it they are already in place. */
  at?: number
}

/**
 * A tree of nodes joined by labelled arrows, such as a Render tree. New nodes
 * enter against `previous`; carried ones stay still.
 */
export function NodeTree({
  layout,
  previous,
  edgeLabel,
  enterAt,
  marks,
}: {
  layout: TreeLayout
  previous?: TreeLayout
  /** What each arrow means, such as "renders". A dashed arrow adds "?". */
  edgeLabel: string
  /** When entering nodes start building. Without it nothing enters. */
  enterAt?: number
  marks?: Record<string, NodeMark>
}) {
  const entering = enterAt === undefined ? undefined : enteringNodes(layout, previous)
  const startOf = (id: string) => {
    const order = entering?.get(id)
    return order === undefined ? undefined : enterAt! + order * TREE_STAGGER_MS
  }

  return (
    <div className="relative" style={{ width: layout.width, height: layout.height }}>
      <svg
        aria-hidden="true"
        className="absolute inset-0"
        width={layout.width}
        height={layout.height}
      >
        {layout.edges.map(({ from, to }) => {
          const start = startOf(to.id)
          const x = (from.x + to.x) / 2
          const y = (from.y + to.y) / 2
          const label = to.optional ? `${edgeLabel}?` : edgeLabel
          return (
            <g
              key={`${from.id}>${to.id}`}
              className={cn(start !== undefined && styles.fadeIn)}
              style={delay(start === undefined ? undefined : start + CONNECTOR_SETTLE_MS)}
            >
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className={cn(styles.arrow, to.optional && styles.optional)}
              />
              <rect
                x={x - label.length * 3.5 - 4}
                y={y - 8}
                width={label.length * 7 + 8}
                height={16}
                rx={4}
                className={styles.labelBack}
              />
              <text x={x} y={y + 4} className={styles.label}>
                {label}
              </text>
            </g>
          )
        })}
      </svg>
      {layout.nodes.map((node) => {
        const start = startOf(node.id)
        const mark = marks?.[node.id]
        return (
          <div
            key={node.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: node.x, top: node.y }}
          >
            <div
              className={cn(start !== undefined && stageStyles.enterRow)}
              style={delay(start)}
            >
              <div
                className={cn(styles.node, mark?.tone && styles[mark.tone])}
                style={delay(mark?.at)}
              >
                <span className="font-semibold text-heading">{node.label}</span>
                {node.detail && (
                  <span className="text-[10.5px] text-muted-foreground">{node.detail}</span>
                )}
              </div>
            </div>
            {mark?.badge && (
              <span className={styles.badge} style={delay(mark.at)}>
                {mark.badge}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
