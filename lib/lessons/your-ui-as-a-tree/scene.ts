/**
 * Stage model for "Your UI as a tree": a Zone showing what in the code shapes
 * the tree, and a Zone drawing the tree itself. A `render` Packet carries a
 * render's data across.
 */

import {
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

export type PacketKind = "render"

export type ZoneId = "code" | "tree"

/**
 * quote and color: the Render tree of one render with each kind of data. both:
 * every component either render can include. modules: the module dependency tree.
 */
export type TreeKind = "quote" | "color" | "both" | "modules"

/** What the code Zone shows. */
export type PaneMode =
  | "quote"
  | "returns"
  | "children"
  | "color"
  | "branches"
  | "roles"
  | "beneath"
  | "imports"
  | "compare"
  | "recap"

/** Which nodes the Step points out. */
export type Mark = "copyright" | "roles" | "beneath" | "differences"

export type UiTreeScene = {
  packets: PacketKind[]
  opening?: boolean
  pane: PaneMode
  tree: TreeKind
  /** The tree differs from the previous Step's, so it builds in. */
  builds?: boolean
  mark?: Mark
  focus?: ZoneId
  recap?: boolean
}

function fancyText(id: string, detail: string, optional?: boolean): TreeNode {
  return { id, label: "FancyText", detail, optional }
}

function renderTree(branch: TreeNode[]): TreeNode {
  return {
    id: "App",
    label: "App",
    children: [
      fancyText("title", "title"),
      {
        id: "Generator",
        label: "InspirationGenerator",
        children: [...branch, { id: "Copyright", label: "Copyright" }],
      },
    ],
  }
}

const file = (name: string, children?: TreeNode[]): TreeNode => ({
  id: `${name}.js`,
  label: `${name}.js`,
  children,
})

export const TREES: Record<TreeKind, TreeNode> = {
  quote: renderTree([fancyText("quote", "quote")]),
  color: renderTree([{ id: "Color", label: "Color" }]),
  both: renderTree([
    fancyText("quote", "quote", true),
    { id: "Color", label: "Color", optional: true },
  ]),
  modules: file("App", [
    file("InspirationGenerator", [file("FancyText"), file("Color"), file("inspirations")]),
    // A module appears under each module that imports it.
    { id: "App>FancyText.js", label: "FancyText.js" },
    file("Copyright"),
  ]),
}

export const TREE_SIZE = { width: 680, height: 370 }

export function layoutFor(kind: TreeKind) {
  return layoutTree(TREES[kind], TREE_SIZE)
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  code: { x: 20, y: 60, w: 330, h: 440 },
  tree: { x: 470, y: 40, w: 720, h: 480 },
}

/** Gap between rows building in the code Zone. */
export const ROW_STAGGER_MS = 120
const MARK_MS = 1100

const LARGEST_TREE = Math.max(...Object.keys(TREES).map((kind) => layoutFor(kind as TreeKind).nodes.length))

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: {
    path: "M 350 280 L 470 280",
    ms: 800,
    reactMs: treeBuildMs(LARGEST_TREE),
    target: "tree",
  },
}

/** The most rows any mode of the code Zone builds. */
const PANE_ROWS = 6

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the code Zone's rows start building in. */
  paneAt: number
  /** When the tree starts building in, if it does this Step. */
  treeAt?: number
  /** When the pointed-out nodes light up. */
  markAt?: number
  end: number
}

export function planScene(scene: UiTreeScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let end = LEAD_MS
  if (scene.opening) {
    zoneAt.code = LEAD_MS
    zoneAt.tree = LEAD_MS + OPENING_STAGGER_MS
    end = openingEnd(LEAD_MS, 2)
  }

  const paneAt = LEAD_MS
  end = Math.max(end, paneAt + (PANE_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS)

  // On the opening Step the Packet waits for the Connector it rides.
  const sendAt = scene.opening
    ? LEAD_MS + OPENING_STAGGER_MS + CONNECTOR_SETTLE_MS
    : LEAD_MS
  const sent = sendPackets(scene.packets, ROUTES, sendAt)

  const count = layoutFor(scene.tree).nodes.length
  let treeAt: number | undefined
  if (scene.builds) {
    treeAt = sent.packets[0]?.arrive ?? LEAD_MS
    end = Math.max(end, treeAt + treeBuildMs(count))
  }
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  let markAt: number | undefined
  if (scene.mark) {
    markAt = scene.builds ? end : LEAD_MS + ENTRANCE_MS
    end = Math.max(end, markAt + count * TREE_STAGGER_MS + MARK_MS)
  }

  return { packets: sent.packets, zoneAt, paneAt, treeAt, markAt, end }
}
