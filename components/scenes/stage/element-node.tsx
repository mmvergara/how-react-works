import { cn } from "@/lib/utils"

import { delay } from "./stage"
import styles from "./stage.module.css"

/** One element in an Element tree as drawn on the Stage. */
export type El = { id: string; type: string; detail?: string; children?: El[] }

/** Position of each element in document order, which is also the order React walks them. */
export function walkOrder(root: El): Map<string, number> {
  const order = new Map<string, number>()
  const visit = (node: El) => {
    order.set(node.id, order.size)
    node.children?.forEach(visit)
  }
  visit(root)
  return order
}

/** How far apart, in ms, elements start their Entrance as a tree builds in. */
export const ELEMENT_STAGGER_MS = 45

export type TreeMotion = {
  order: Map<string, number>
  /** When the tree starts building in; each element follows in walk order. */
  enterAt?: number
  changed?: Set<string>
  tone?: "old" | "new"
  markAt?: number
  /** Lay each `li`'s children side by side when there is room. */
  wide?: boolean
}

export function ElementNode({ node, motion }: { node: El; motion: TreeMotion }) {
  const index = motion.order.get(node.id) ?? 0
  const isChanged = motion.changed?.has(node.id) ?? false
  const leaf = !node.children
  const inlineChildren =
    node.type === "button" || (motion.wide && node.type === "li")

  const animation = cn(
    motion.enterAt !== undefined && styles.enterRow,
    isChanged &&
      motion.markAt !== undefined &&
      (motion.tone === "new" ? styles.changedNew : styles.changedOld)
  )
  const animationStyle =
    motion.enterAt !== undefined
      ? delay(motion.enterAt + index * ELEMENT_STAGGER_MS)
      : isChanged && motion.markAt !== undefined
        ? delay(motion.markAt)
        : undefined

  const tag = (
    <>
      <span className="text-primary">&lt;{node.type}&gt;</span>
      {node.detail && (
        <span
          className={cn(
            "truncate",
            isChanged ? "font-semibold text-heading" : "text-muted-foreground"
          )}
        >
          {node.detail}
        </span>
      )}
    </>
  )

  if (leaf) {
    return (
      <span className={cn(styles.chip, animation)} style={animationStyle}>
        {tag}
      </span>
    )
  }

  if (inlineChildren && node.type === "button") {
    return (
      <span
        className={cn(styles.chip, "gap-1.5 pr-1", animation)}
        style={animationStyle}
      >
        {tag}
        {node.children?.map((child) => (
          <ElementNode key={child.id} node={child} motion={motion} />
        ))}
      </span>
    )
  }

  return (
    <div className={cn(styles.box, animation)} style={animationStyle}>
      <div className="flex items-center gap-2 px-1 pb-1.5">
        {tag}
      </div>
      <div
        className={cn(
          "flex gap-1.5",
          inlineChildren ? "flex-row flex-wrap items-center" : "flex-col items-start"
        )}
      >
        {node.children?.map((child) => (
          <ElementNode key={child.id} node={child} motion={motion} />
        ))}
      </div>
    </div>
  )
}
