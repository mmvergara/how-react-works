/**
 * Stage model for "Pure components & StrictMode": a Zone holding what exists
 * outside the components, and a Zone showing each call and what it returned.
 * A `render` Packet carries the inputs across.
 */

import {
  CLICK_MS,
  ENTRANCE_MS,
  LEAD_MS,
  OPENING_STAGGER_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

export type PacketKind = "render"

export type ZoneId = "outside" | "calls"

/**
 * same: a pure component called twice with equal props. again: an impure one
 * called twice with equal props. props: the number passed in. strict and
 * strict-pure: every component called twice, impure then pure. local: an array
 * filled during one render. handler: a render, then a click.
 */
export type CallsMode =
  | "same"
  | "again"
  | "props"
  | "strict"
  | "strict-pure"
  | "local"
  | "handler"

export type PureScene = {
  packets: PacketKind[]
  outside: { enters?: boolean }
  calls: { mode: CallsMode; enters?: boolean }
  focus?: ZoneId
  recap?: boolean
}

export const NAMES = ["Lamp", "Desk", "Chair"]

export type Call = {
  name: string
  /** The number in the returned `<li>`. */
  number: number
  /** The first of a doubled pair, whose result is not the one on the page. */
  extra: boolean
}

/**
 * Renders one tag per name. The impure component numbers each call from a
 * variable outside itself; the pure one is handed its number.
 */
export function runCalls(component: "impure" | "pure", twice: boolean): Call[] {
  let count = 0
  return NAMES.flatMap((name, index) =>
    (twice ? [true, false] : [false]).map((extra) => ({
      name,
      number: component === "impure" ? ++count : index + 1,
      extra,
    }))
  )
}

/** What the outside `count` variable holds once a Step's calls have run. */
export const COUNT_AFTER: Record<CallsMode, number> = {
  same: 0,
  again: 2,
  props: 0,
  strict: 6,
  "strict-pure": 0,
  local: 0,
  handler: 0,
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  outside: { x: 20, y: 60, w: 330, h: 440 },
  calls: { x: 470, y: 40, w: 720, h: 480 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
const FLASH_MS = 1100

/** The latest any node starts its Entrance after its pane does, in row staggers. */
const CALL_STAGGERS: Record<CallsMode, number> = {
  same: 1,
  again: 1,
  props: 2,
  strict: 5,
  "strict-pure": 5,
  local: 4,
  handler: 2,
}

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: {
    path: "M 350 280 L 470 280",
    ms: 800,
    reactMs: Math.max(...Object.values(CALL_STAGGERS)) * ROW_STAGGER_MS + ENTRANCE_MS,
    target: "calls",
  },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  /** When the calls start building in. */
  callsAt?: number
  /** When the outcome shows: verdicts, a changed `count`, or the click. */
  markAt?: number
  end: number
}

export function planScene(scene: PureScene): ScenePlan {
  const opening = Boolean(scene.outside.enters)
  const zoneAt: ScenePlan["zoneAt"] = {}
  if (opening) {
    zoneAt.outside = LEAD_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, LEAD_MS)
  Object.assign(zoneAt, sent.arrivals)

  let end = opening ? openingEnd(LEAD_MS, 2) : LEAD_MS
  let callsAt: number | undefined
  if (scene.calls.enters) {
    callsAt = sent.packets[0]?.arrive ?? (opening ? LEAD_MS + OPENING_STAGGER_MS : LEAD_MS)
    end = Math.max(end, callsAt + CALL_STAGGERS[scene.calls.mode] * ROW_STAGGER_MS + ENTRANCE_MS)
  }
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  // The outcome waits until every call has landed.
  const markAt = end
  const wait = scene.calls.mode === "handler" ? CLICK_MS : 0
  end = markAt + wait + CALL_STAGGERS[scene.calls.mode] * ROW_STAGGER_MS + FLASH_MS

  return { packets: sent.packets, zoneAt, callsAt, markAt, end }
}
