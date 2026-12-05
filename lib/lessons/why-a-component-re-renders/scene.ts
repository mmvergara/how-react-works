/**
 * Stage model for "Why a component re-renders": a Zone showing what triggered
 * the render, a Zone drawing the Render tree with the components React calls
 * lit up, and the Real DOM. `render` and `setState` Packets carry a trigger to
 * the tree; a `commit` Packet carries changes on to the DOM.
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

export type PacketKind = "render" | "setState" | "commit"

export type ZoneId = "trigger" | "tree" | "dom"

export type NodeId = "App" | "Header" | "Gallery" | "Photo" | "Caption"

const leaf = (id: NodeId): TreeNode => ({ id, label: id })

export const TREE: TreeNode = {
  id: "App",
  label: "App",
  children: [
    leaf("Header"),
    { id: "Gallery", label: "Gallery", children: [leaf("Photo"), leaf("Caption")] },
  ],
}

export const TREE_SIZE = { width: 460, height: 340 }

export const LAYOUT = layoutTree(TREE, TREE_SIZE)

/**
 * The components a render calls when `from` is where it starts: that one and
 * everything it renders, all the way down, in walk order.
 */
export function renderedBy(from: NodeId): NodeId[] {
  const walk = (node: TreeNode): NodeId[] => [
    node.id as NodeId,
    ...(node.children ?? []).flatMap(walk),
  ]
  const find = (node: TreeNode): TreeNode | undefined =>
    node.id === from ? node : node.children?.map(find).find(Boolean)
  return walk(find(TREE)!)
}

/** What the trigger Zone shows. */
export type PaneMode =
  | "reasons"
  | "root"
  | "firstCommit"
  | "click"
  | "restart"
  | "cascade"
  | "props"
  | "compare"
  | "recap"

export type RenderTreeMarks = {
  /** Components React calls, lit in this order. */
  rendered?: NodeId[]
  /** Components this render leaves alone. */
  skipped?: NodeId[]
  badges?: Partial<Record<NodeId, string>>
}

export type Screen = {
  /** The photo number on screen; absent before the first commit. */
  photo?: number
  /** The number it replaces during this Step. */
  from?: number
}

export type ReRenderScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** A click on the Next button starts the Step. */
  click?: boolean
  packets: PacketKind[]
  pane: PaneMode
  tree: RenderTreeMarks
  dom: Screen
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
/** The most rows the trigger Zone or the Real DOM builds one after another. */
const MAX_ROWS = 4
const ROWS_MS = (MAX_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS

const TO_TREE = "M 350 280 L 440 280"
const treeReactMs = (LAYOUT.nodes.length - 1) * TREE_STAGGER_MS + MARK_MS

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: { path: TO_TREE, ms: 700, reactMs: treeReactMs, target: "tree" },
  setState: { path: TO_TREE, ms: 700, reactMs: treeReactMs, target: "tree" },
  commit: { path: "M 940 280 L 1030 280", ms: 700, reactMs: FLASH_MS, target: "dom" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the trigger Zone's rows start building in. */
  paneAt: number
  /** When the first component lights up. */
  markAt: number
  /** When the Real DOM changes. */
  domAt: number
  end: number
}

export function planScene(scene: ReRenderScene): ScenePlan {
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
  const domAt = sent.arrivals.dom ?? cursor
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  const marked = Math.max(
    scene.tree.rendered?.length ?? 0,
    scene.tree.skipped?.length ?? 0,
    Object.keys(scene.tree.badges ?? {}).length
  )
  if (marked) {
    end = Math.max(end, markAt + (marked - 1) * TREE_STAGGER_MS + MARK_MS)
  }
  if (scene.dom.photo !== undefined) {
    end = Math.max(end, domAt + Math.max(ROWS_MS, FLASH_MS))
  }

  return { packets: sent.packets, zoneAt, clickAt, paneAt, markAt, domAt, end }
}
