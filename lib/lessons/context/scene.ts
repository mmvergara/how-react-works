/**
 * Stage model for "Context": a Zone saying what happened, a Zone drawing the UI
 * tree with the provided value and the components React calls, and the Real
 * DOM. A `setState` Packet carries the update to the tree; a `commit` Packet
 * carries changes on to the DOM.
 */

import {
  CLICK_MS,
  CONNECTOR_SETTLE_MS,
  ENTRANCE_MS,
  LEAD_MS,
  OPENING_STAGGER_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"
import { TREE_STAGGER_MS, layoutTree, treeBuildMs, type TreeNode } from "@/lib/stage/tree"

export type PacketKind = "setState" | "commit"

export type ZoneId = "trigger" | "tree" | "dom"

export type NodeId = "App" | "ThemeProvider" | "ThemeContext" | "button" | "Page" | "Title"

export const TREE: TreeNode = {
  id: "App",
  label: "App",
  children: [
    {
      id: "ThemeProvider",
      label: "ThemeProvider",
      children: [
        {
          id: "ThemeContext",
          label: "ThemeContext",
          children: [
            { id: "button", label: "button" },
            { id: "Page", label: "Page", children: [{ id: "Title", label: "Title" }] },
          ],
        },
      ],
    },
  ],
}

export const TREE_SIZE = { width: 460, height: 380 }

export const LAYOUT = layoutTree(TREE, TREE_SIZE)

/** The nodes above `id`, closest first: where React looks for a provider. */
export function ancestorsOf(id: NodeId): NodeId[] {
  const walk = (node: TreeNode, above: NodeId[]): NodeId[] | undefined => {
    if (node.id === id) {
      return above
    }
    for (const child of node.children ?? []) {
      const found = walk(child, [node.id as NodeId, ...above])
      if (found) {
        return found
      }
    }
  }
  return walk(TREE, []) ?? []
}

/**
 * The value `id` reads: the one on the closest provider above it, or the
 * default when no provider is above it.
 */
export function readContext(
  id: NodeId,
  provided: Partial<Record<NodeId, string>>,
  fallback: string
): string {
  const provider = ancestorsOf(id).find((above) => provided[above] !== undefined)
  return provider ? provided[provider]! : fallback
}

export type Theme = "light" | "dark"

export type Row = { text: string; note?: string }

export type ContextScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** A click on the Dark mode button starts the Step. */
  click?: boolean
  packets: PacketKind[]
  pane: { title: string; rows: Row[] }
  tree: {
    /** Nodes lit in this order. */
    lit?: NodeId[]
    /** Components this render leaves alone. */
    skipped?: NodeId[]
    badges?: Partial<Record<NodeId, string>>
  }
  /** The theme on screen once the Step has finished. */
  theme: Theme
  /** The theme it replaces during this Step. */
  from?: Theme
  focus?: ZoneId
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  trigger: { x: 20, y: 60, w: 330, h: 440 },
  tree: { x: 440, y: 60, w: 500, h: 440 },
  dom: { x: 1030, y: 60, w: 160, h: 440 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
const MARK_MS = 700
const FLASH_MS = 1100
/** The most rows the left Zone or the Real DOM builds one after another. */
const MAX_ROWS = 4
const ROWS_MS = (MAX_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  setState: {
    path: "M 350 280 L 440 280",
    ms: 700,
    reactMs: (LAYOUT.nodes.length - 1) * TREE_STAGGER_MS + MARK_MS,
    target: "tree",
  },
  commit: { path: "M 940 280 L 1030 280", ms: 700, reactMs: FLASH_MS, target: "dom" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the left Zone's rows start building in. */
  paneAt: number
  /** When the first node lights up. */
  markAt: number
  /** When the Real DOM changes. */
  domAt: number
  end: number
}

export function planScene(scene: ContextScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  let end = LEAD_MS
  if (scene.enters) {
    zoneAt.trigger = LEAD_MS
    zoneAt.tree = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
    // The tree's nodes build in after its Zone starts arriving.
    end = Math.max(cursor, zoneAt.tree + CONNECTOR_SETTLE_MS + treeBuildMs(LAYOUT.nodes.length))
  }

  const paneAt = zoneAt.trigger ?? LEAD_MS
  end = Math.max(end, paneAt + ROWS_MS)

  let clickAt: number | undefined
  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const markAt = sent.arrivals.tree ?? cursor
  const domAt = sent.arrivals.dom ?? zoneAt.dom ?? cursor
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  const { lit = [], skipped = [], badges = {} } = scene.tree
  const marked = Math.max(lit.length, skipped.length, Object.keys(badges).length)
  if (marked) {
    end = Math.max(end, markAt + (marked - 1) * TREE_STAGGER_MS + MARK_MS)
  }
  end = Math.max(end, domAt + Math.max(ROWS_MS, FLASH_MS))

  return { packets: sent.packets, zoneAt, clickAt, paneAt, markAt, domAt, end }
}
