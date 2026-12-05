/**
 * Stage model for "JSX to elements": three Zones in a row (JSX, Compiled call,
 * Element object). A `compile` Packet rewrites the JSX into calls, and a `call`
 * Packet runs them to produce the element object.
 */

import {
  ENTRANCE_MS,
  LEAD_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

export type PacketKind = "compile" | "call"

export type ZoneId = "jsx" | "compiled" | "object"

export type JsxScene = {
  packets: PacketKind[]
  jsx: { enters?: boolean }
  compiled: {
    shown: boolean
    enters?: boolean
    /** Number the calls in the order they run. */
    order?: boolean
  }
  object: {
    mode: "empty" | "collapsed" | "nested" | "json"
    enters?: boolean
  }
  focus?: ZoneId
  recap?: boolean
}

/** World size of the Stage, in px. */
export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  jsx: { x: 20, y: 125, w: 320, h: 290 },
  compiled: { x: 420, y: 125, w: 360, h: 290 },
  object: { x: 840, y: 40, w: 350, h: 470 },
}

const MID_Y = 270

/** Gap between groups of object lines as nested elements are built one by one. */
export const BUILD_GROUP_MS = 380
/** Gap between lines of a Zone's code as it enters. */
export const LINE_STAGGER_MS = 45
/** Gap between the call-order badges. */
export const ORDER_STAGGER_MS = 300

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  compile: {
    path: `M 340 ${MID_Y} L 420 ${MID_Y}`,
    ms: 800,
    reactMs: 1000,
    target: "compiled",
  },
  call: {
    path: `M 780 ${MID_Y} L 840 ${MID_Y}`,
    ms: 800,
    reactMs: 2 * BUILD_GROUP_MS + 10 * LINE_STAGGER_MS + ENTRANCE_MS,
    target: "object",
  },
}

export const PACKET_LABELS: Record<PacketKind, string> = {
  compile: "compile",
  call: "call",
}

/** Where the recap captions sit, below the Zones near each Connector. */
export const CAPTION_SPOTS: Record<PacketKind, { x: number; y: number }> = {
  compile: { x: 380, y: 440 },
  call: { x: 745, y: 440 },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  /** When each Zone starts reacting this Step, in ms. */
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the call-order badges start popping in. */
  orderAt?: number
  end: number
}

/**
 * Lays out a Step's motion: call-order badges first, then Packets one after
 * another.
 */
export function planScene(scene: JsxScene): ScenePlan {
  let cursor = LEAD_MS
  const zoneAt: ScenePlan["zoneAt"] = {}
  let end = cursor
  let orderAt: number | undefined

  if (scene.jsx.enters && !scene.packets.length) {
    zoneAt.jsx = cursor
    end = openingEnd(cursor, 3)
  }

  if (scene.compiled.order) {
    orderAt = cursor
    cursor += 3 * ORDER_STAGGER_MS + 200
    end = cursor
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  Object.assign(zoneAt, sent.arrivals)
  if (sent.packets.length) {
    cursor = sent.end
    end = Math.max(end, cursor)
  }

  return { packets: sent.packets, zoneAt, orderAt, end }
}
