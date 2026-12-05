/**
 * Stage model for "How a render works": three Zones (Component, Element tree,
 * Real DOM) and the Packets that move between them.
 */

import {
  CLICK_MS,
  ENTRANCE_MS,
  LEAD_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

export type PacketKind = "render" | "commit" | "setState" | "compare"

export type ZoneId = "component" | "tree" | "dom"

export type RenderScene = {
  /** Packets in the order they travel. Each one's arrival changes its target. */
  packets: PacketKind[]
  component: {
    /** `null` until the first render has run `useState`. */
    likes: number[] | null
    renders: number
    enters?: boolean
  }
  tree: {
    mode: "empty" | "single" | "split"
    /** Like counts baked into the newest tree. */
    likes?: number[]
    /** Like counts in the previous tree, shown beside the new one when split. */
    previous?: number[]
    /** Whether the newest tree plays its Entrance this Step. */
    enters?: boolean
    /** Mark the text that changed since the previous render. */
    showChanges?: boolean
  }
  dom: {
    likes: number[] | null
    /** Index of the product whose like button is clicked. */
    click?: number
    /** Index of the product whose count is patched this Step. */
    patch?: number
    enters?: boolean
  }
  /** Zone the narration is about; the others are dimmed. */
  focus?: ZoneId
  recap?: boolean
}

export const PRODUCTS = ["Lamp", "Desk", "Chair"] as const

/** World size of the Stage, in px. */
export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  component: { x: 20, y: 125, w: 220, h: 270 },
  tree: { x: 370, y: 40, w: 480, h: 440 },
  dom: { x: 980, y: 125, w: 210, h: 270 },
}

const MID_Y = 260
const LOOP_Y = 520

/** x of the gap between the two panes of a split Element tree. */
export const SPLIT_GAP_X = 610

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: {
    path: `M 240 ${MID_Y} L 370 ${MID_Y}`,
    ms: 800,
    reactMs: 1000,
    target: "tree",
  },
  commit: {
    path: `M 850 ${MID_Y} L 980 ${MID_Y}`,
    ms: 800,
    reactMs: 900,
    target: "dom",
  },
  setState: {
    path: `M 1085 395 L 1085 ${LOOP_Y} L 130 ${LOOP_Y} L 130 395`,
    ms: 1600,
    reactMs: 600,
    target: "component",
  },
  compare: {
    path: `M ${SPLIT_GAP_X} 96 L ${SPLIT_GAP_X} 470`,
    ms: 1400,
    reactMs: 700,
    target: "tree",
  },
}

/** Where the recap labels sit, on the Connector of each phase. */
export const PHASE_SPOTS = {
  trigger: { x: 608, y: LOOP_Y },
  render: { x: 305, y: MID_Y - 40 },
  commit: { x: 915, y: MID_Y - 40 },
}

export const PACKET_LABELS: Record<PacketKind, string> = {
  render: "render",
  commit: "commit",
  setState: "setState",
  compare: "compare",
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  /** When each Zone starts reacting this Step, in ms. */
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the click lands on the Real DOM, if there is one. */
  clickAt?: number
  /** When the change marks appear. */
  markAt?: number
  end: number
}

/**
 * Lays out a Step's motion on one timeline: Packets travel one after another,
 * and each target Zone starts changing when its Packet arrives.
 */
export function planScene(scene: RenderScene): ScenePlan {
  let cursor = LEAD_MS
  const zoneAt: ScenePlan["zoneAt"] = {}
  let clickAt: number | undefined
  let end = cursor

  if (scene.component.enters && !scene.packets.length) {
    zoneAt.component = cursor
    end = openingEnd(cursor, 3)
  }

  if (scene.dom.click !== undefined) {
    clickAt = cursor
    cursor += CLICK_MS
    end = cursor
  }

  if (scene.recap) {
    end = cursor + 3 * 450 + ENTRANCE_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  // The compare Packet stays inside the tree Zone: it marks what changed rather than changing the Zone.
  for (const packet of sent.packets) {
    if (packet.kind !== "compare") {
      zoneAt[ROUTES[packet.kind].target] = packet.arrive
    }
  }
  const markAt = sent.packets.find((packet) => packet.kind === "compare")?.arrive
  if (sent.packets.length) {
    end = sent.end
  }

  return { packets: sent.packets, zoneAt, clickAt, markAt, end }
}
