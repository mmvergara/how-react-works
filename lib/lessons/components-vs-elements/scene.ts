/**
 * Stage model for "Components vs elements": a Components Zone holding the two
 * component functions, and an Element tree Zone. A `render` Packet from a
 * component unfolds its Component elements into the Host elements they return.
 */

import {
  ENTRANCE_MS,
  LEAD_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

/** Rendering ProductList, or rendering each ProductRow element. Both are drawn as `render`. */
export type PacketKind = "renderList" | "renderRow"

export type ZoneId = "components" | "tree"

export type CveScene = {
  packets: PacketKind[]
  components: {
    enters?: boolean
    /** ProductList calls ProductRow itself instead of returning <ProductRow />. */
    calledDirectly?: boolean
  }
  tree: {
    /**
     * folded: Component elements not rendered yet.
     * unfolded: each Component element holds the Host elements it returned.
     * inlined: ProductRow was called directly, so only Host elements exist.
     */
    mode: "empty" | "folded" | "unfolded" | "inlined"
    enters?: boolean
  }
  /** Label each element by kind, or light up only the Host elements. */
  mark?: "kinds" | "host"
  focus?: ZoneId
  recap?: boolean
}

export const PRODUCTS = [
  { name: "Lamp", likes: 3 },
  { name: "Desk", likes: 8 },
  { name: "Chair", likes: 5 },
] as const

/** The direct call that passes ProductRow the same props its element would. */
export const DIRECT_CALL = "ProductRow({ name: p.name, likes: p.likes })"

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  components: { x: 20, y: 60, w: 330, h: 440 },
  tree: { x: 470, y: 40, w: 720, h: 480 },
}

/** Centre y of each component card, in world coordinates; the routes leave from here. */
export const CARD_Y = { list: 165, row: 375 }

/** Gap between the three rows unfolding. */
export const ROW_STAGGER_MS = 260
export const NODE_STAGGER_MS = 45
const FLASH_MS = 1100

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  renderList: {
    path: `M 350 ${CARD_Y.list} L 470 ${CARD_Y.list}`,
    ms: 800,
    reactMs: 5 * NODE_STAGGER_MS + ENTRANCE_MS,
    target: "tree",
  },
  renderRow: {
    path: `M 350 ${CARD_Y.row} L 470 ${CARD_Y.row}`,
    ms: 800,
    reactMs: 2 * ROW_STAGGER_MS + 4 * NODE_STAGGER_MS + ENTRANCE_MS,
    target: "tree",
  },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the tree reacts to each Packet, in order. */
  treeAt: Partial<Record<PacketKind, number>>
  markAt?: number
  end: number
}

export function planScene(scene: CveScene): ScenePlan {
  let cursor = LEAD_MS
  let end = cursor
  const zoneAt: ScenePlan["zoneAt"] = {}
  const treeAt: ScenePlan["treeAt"] = {}
  let markAt: number | undefined

  if (scene.components.enters && !scene.packets.length) {
    zoneAt.components = cursor
    end = openingEnd(cursor, 2)
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  Object.assign(zoneAt, sent.arrivals)
  for (const packet of sent.packets) {
    treeAt[packet.kind] = packet.arrive
  }
  if (sent.packets.length) {
    cursor = sent.end
    end = Math.max(end, cursor)
  }

  if (scene.mark) {
    markAt = cursor
    end = Math.max(end, markAt + FLASH_MS)
  }

  return { packets: sent.packets, zoneAt, treeAt, markAt, end }
}
