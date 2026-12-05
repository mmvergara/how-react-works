/**
 * Layout and timing for a node-and-arrow tree on a Stage, such as a Render tree.
 * Nodes build in walk order, and each arrow fades in once its child has landed.
 */

import { CONNECTOR_FADE_MS, CONNECTOR_SETTLE_MS, ENTRANCE_MS } from "./timeline"

export type TreeNode = {
  id: string
  label: string
  /** Shown small beside the label, to tell two nodes of one name apart. */
  detail?: string
  /** The arrow from the parent is dashed: the child is only sometimes there. */
  optional?: boolean
  children?: TreeNode[]
}

export type PlacedNode = Omit<TreeNode, "children"> & { x: number; y: number }

export type TreeLayout = {
  width: number
  height: number
  /** In walk order. */
  nodes: PlacedNode[]
  edges: { from: PlacedNode; to: PlacedNode }[]
}

/** Gap between nodes building in. */
export const TREE_STAGGER_MS = 120
/** Distance from the box's top and bottom to the first and last rows' centres. */
const ROW_INSET = 30

/** Every leaf gets an equal column, and a parent sits midway over its outer children. */
export function layoutTree(
  root: TreeNode,
  size: { width: number; height: number }
): TreeLayout {
  const countLeaves = (node: TreeNode): number =>
    node.children?.length
      ? node.children.reduce((sum, child) => sum + countLeaves(child), 0)
      : 1
  const depthOf = (node: TreeNode): number =>
    1 + Math.max(0, ...(node.children ?? []).map(depthOf))

  const column = size.width / countLeaves(root)
  const rowGap = (size.height - 2 * ROW_INSET) / Math.max(1, depthOf(root) - 1)
  const nodes: PlacedNode[] = []
  const edges: TreeLayout["edges"] = []
  let leaf = 0

  const place = ({ children, ...node }: TreeNode, depth: number): PlacedNode => {
    const placed: PlacedNode = { ...node, x: 0, y: ROW_INSET + depth * rowGap }
    nodes.push(placed)
    const below = (children ?? []).map((child) => {
      const edge = { from: placed, to: undefined as unknown as PlacedNode }
      edges.push(edge)
      edge.to = place(child, depth + 1)
      return edge.to
    })
    placed.x = below.length
      ? (below[0].x + below[below.length - 1].x) / 2
      : (leaf++ + 0.5) * column
    return placed
  }
  place(root, 0)

  return { ...size, nodes, edges }
}

/**
 * Which nodes make an Entrance, mapped to their place in the build order. New
 * nodes enter; if any node carried over would move, the whole tree rebuilds.
 */
export function enteringNodes(
  layout: TreeLayout,
  previous?: TreeLayout
): Map<string, number> {
  const before = new Map(previous?.nodes.map((node) => [node.id, node]))
  const moved = layout.nodes.some((node) => {
    const old = before.get(node.id)
    return old !== undefined && (old.x !== node.x || old.y !== node.y)
  })
  const entering = layout.nodes.filter((node) => moved || !before.has(node.id))
  return new Map(entering.map((node, order) => [node.id, order]))
}

/** How long a tree of `count` entering nodes takes to land, arrows included. */
export function treeBuildMs(count: number) {
  return (
    (count - 1) * TREE_STAGGER_MS +
    Math.max(ENTRANCE_MS, CONNECTOR_SETTLE_MS + CONNECTOR_FADE_MS)
  )
}
