/**
 * Stage model for "Keys & lists": a Data Zone holding the arrays, and an
 * Element tree Zone. A `render` Packet carries the data across, and each item
 * arrives as one element with a key.
 */

import {
  ENTRANCE_MS,
  LEAD_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

export type PacketKind = "render"

export type ZoneId = "data" | "tree"

/** Where a row's key comes from. */
export type KeyKind = "id" | "index" | "random"

export type KeysScene = {
  packets: PacketKind[]
  data: {
    enters?: boolean
    /** Show the second array, rendered into its own list. */
    deals?: boolean
    /** A new product has been added to the top of the array. */
    inserted?: boolean
  }
  tree: {
    /**
     * list: one <ul> of rows. siblings: two lists side by side.
     * element: one element object beside the props its component receives.
     * compare: the keys of one render beside the keys of the next.
     */
    mode: "empty" | "list" | "siblings" | "element" | "compare"
    keys?: KeyKind
    enters?: boolean
  }
  /** Light up every key. */
  mark?: "keys"
  focus?: ZoneId
  recap?: boolean
}

export type Product = { id: number; name: string }

export const PRODUCTS: Product[] = [
  { id: 31, name: "Lamp" },
  { id: 47, name: "Desk" },
  { id: 52, name: "Chair" },
]

export const DEALS: Product[] = [PRODUCTS[1]]

export const ADDED: Product = { id: 68, name: "Rug" }

/** Stand-ins for Math.random(): a fresh set on every render. */
const RANDOM_KEYS = [
  ["0.82", "0.17", "0.55"],
  ["0.09", "0.64", "0.38", "0.91"],
]

export type KeyedRow = { key: string; name: string }

function keyedRows(kind: KeyKind, products: Product[], render: number): KeyedRow[] {
  return products.map((product, index) => ({
    name: product.name,
    key:
      kind === "id"
        ? String(product.id)
        : kind === "index"
          ? String(index)
          : RANDOM_KEYS[render][index],
  }))
}

export function rowsBefore(kind: KeyKind) {
  return keyedRows(kind, PRODUCTS, 0)
}

/**
 * The rows after a product is added at the top, each judged by what its key
 * named before: the `same` item, some `other` item, or nothing (`new`).
 */
export function compareKeys(kind: KeyKind) {
  const before = new Map(rowsBefore(kind).map((row) => [row.key, row.name]))
  return keyedRows(kind, [ADDED, ...PRODUCTS], 1).map((row) => {
    const named = before.get(row.key)
    const verdict: "same" | "other" | "new" =
      named === undefined ? "new" : named === row.name ? "same" : "other"
    return { ...row, named, verdict }
  })
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  data: { x: 20, y: 60, w: 330, h: 440 },
  tree: { x: 470, y: 40, w: 720, h: 480 },
}

/** Gap between rows, or elements, building in. */
export const ROW_STAGGER_MS = 120
const FLASH_MS = 1100

/** The latest any node starts its Entrance after its tree does, in row staggers. */
const TREE_STAGGERS: Record<KeysScene["tree"]["mode"], number> = {
  empty: 0,
  list: 3,
  siblings: 6,
  element: 2,
  compare: 3,
}

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: {
    path: "M 350 280 L 470 280",
    ms: 800,
    reactMs: TREE_STAGGERS.siblings * ROW_STAGGER_MS + ENTRANCE_MS,
    target: "tree",
  },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the tree's contents start building in. */
  treeAt?: number
  /** When keys light up, or the compared keys get their verdicts. */
  markAt?: number
  end: number
}

export function planScene(scene: KeysScene): ScenePlan {
  let end = LEAD_MS
  const zoneAt: ScenePlan["zoneAt"] = {}

  if (scene.data.enters && !scene.packets.length) {
    zoneAt.data = LEAD_MS
    end = openingEnd(LEAD_MS, 2)
  } else if (scene.data.enters) {
    end = LEAD_MS + TREE_STAGGERS.list * ROW_STAGGER_MS + ENTRANCE_MS
  }

  // New data lands first, then the render that reads it.
  const sent = sendPackets(scene.packets, ROUTES, end)
  Object.assign(zoneAt, sent.arrivals)

  let treeAt: number | undefined
  if (scene.tree.enters) {
    treeAt = sent.packets[0]?.arrive ?? LEAD_MS
    end = Math.max(end, treeAt + TREE_STAGGERS[scene.tree.mode] * ROW_STAGGER_MS + ENTRANCE_MS)
  }
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  let markAt: number | undefined
  if (scene.mark || scene.tree.mode === "compare") {
    markAt = end
    end = markAt + TREE_STAGGERS[scene.tree.mode] * ROW_STAGGER_MS + FLASH_MS
  }

  return { packets: sent.packets, zoneAt, treeAt, markAt, end }
}
