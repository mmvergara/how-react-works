/**
 * Stage model for "State is a hook's memory": a Zone for one call of the
 * component, a Zone for the list React keeps for each copy of it, and the Real
 * DOM. A `setState` Packet carries a new value into the list; a `render` Packet
 * carries the kept values back into the next call.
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

export type PacketKind = "setState" | "render"

export type ZoneId = "component" | "memory" | "dom"

/** A value on the Stage. With `from`, it starts as that and swaps during the Step. */
export type Value = { value: string; from?: string }

/** One line of the call: what the code says, and what it got. */
export type Row = Value & { code: string; tone?: "bad" | "muted" }

export type Slot = Value & { name: string }

export type Screen = {
  /** What each copy of the gallery shows. */
  copies: Value[]
  /** A message in place of the gallery. */
  error?: string
}

export type MemoryScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  packets: PacketKind[]
  /** A click on this copy's Next button starts the Step. */
  click?: number
  /** A new title is a new call, so its rows build in again. */
  component: { title: string; rows: Row[] }
  /** One list per copy of the component; none when nothing is kept. */
  memory: Slot[][]
  dom: Screen
  /** Step through the list in call order. */
  mark?: "order"
  focus?: ZoneId
  recap?: boolean
}

/**
 * Hands the kept values to the hook calls of a render purely by position, as
 * React matches them: the names are never consulted.
 */
export function matchByOrder(kept: string[], calls: string[]): Record<string, string> {
  return Object.fromEntries(calls.map((call, index) => [call, kept[index]]))
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  component: { x: 20, y: 60, w: 470, h: 440 },
  memory: { x: 590, y: 60, w: 300, h: 440 },
  dom: { x: 990, y: 60, w: 200, h: 440 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
const FLASH_MS = 1100
/** The most rows or slots any pane builds one after another. */
const MAX_STAGGERS = 4

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  setState: { path: "M 990 280 L 890 280", ms: 700, reactMs: FLASH_MS, target: "memory" },
  render: {
    path: "M 590 280 L 490 280",
    ms: 700,
    reactMs: MAX_STAGGERS * ROW_STAGGER_MS + ENTRANCE_MS,
    target: "component",
  },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When each Zone's contents build in or change. */
  componentAt: number
  memoryAt: number
  domAt: number
  /** When the list is walked in call order. */
  markAt?: number
  end: number
}

export function planScene(scene: MemoryScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  if (scene.enters) {
    zoneAt.component = LEAD_MS
    zoneAt.memory = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
  }

  let clickAt: number | undefined
  if (scene.click !== undefined) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const setState = sent.packets.find((packet) => packet.kind === "setState")
  const render = sent.packets.find((packet) => packet.kind === "render")

  // On the opening Step the contents arrive with their Zones, then a click changes them.
  const componentAt = render?.arrive ?? cursor
  const memoryAt = setState?.arrive ?? render?.start ?? cursor
  // The page follows once the call's rows have landed.
  const domAt = render ? componentAt + MAX_STAGGERS * ROW_STAGGER_MS : cursor

  let end = Math.max(sent.end, Math.max(componentAt, memoryAt, domAt) + FLASH_MS)

  let markAt: number | undefined
  if (scene.mark) {
    markAt = end
    end = markAt + MAX_STAGGERS * ROW_STAGGER_MS + FLASH_MS
  }

  return {
    packets: sent.packets,
    zoneAt,
    clickAt,
    componentAt,
    memoryAt,
    domAt,
    markAt,
    end,
  }
}
