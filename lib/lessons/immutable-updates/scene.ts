/**
 * Stage model for "Immutable updates": a Zone with the objects in memory, a
 * Zone where React compares the old and next state, and the browser. A
 * `setState` Packet carries the next value to the comparison; only a different
 * object sends a `render` Packet back and a `commit` Packet to the page.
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

export type PacketKind = "setState" | "render" | "commit"

export type ZoneId = "objects" | "compare" | "dom"

export type Field = {
  name: string
  value: string
  /** The object this field refers to; `value` shows its id. */
  pointsTo?: string
}

/** One object or array in memory. Its `id` stands for its identity. */
export type HeapObject = {
  id: string
  /** Nested objects sit in the second column. */
  nested?: boolean
  fields: Field[]
}

export type ImmutableScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** Which state variable the Step is about; a change rebuilds the Zones. */
  topic: "person" | "tags"
  /** Names the run of the page the Step belongs to; a new one starts over. */
  page: number
  packets: PacketKind[]
  /** The handler a click on the page runs. */
  handler?: string
  /** On a Step that starts a new run of the page, what it held before the click. */
  start?: { objects: HeapObject[]; dom: [string, string][] }
  objects: HeapObject[]
  /** The object React keeps as state once the Step is over. */
  state: string
  /** The two values given to `Object.is`. */
  compared?: { current: string; next: string }
  /** What the page shows, as label and value pairs. */
  dom: [string, string][]
  focus?: ZoneId
  recap?: boolean
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  objects: { x: 20, y: 60, w: 560, h: 440 },
  compare: { x: 680, y: 60, w: 220, h: 440 },
  dom: { x: 1000, y: 60, w: 190, h: 440 },
}

/** Gap between an object card's rows building in. */
export const LINE_STAGGER_MS = 90
/** The most rows a card builds one after another: its title and three fields. */
const MAX_LINES = 4
/** How long the handler's writes to memory take to show. */
const WRITE_MS = MAX_LINES * LINE_STAGGER_MS + ENTRANCE_MS
const FLASH_MS = 1100

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  setState: { path: "M 580 190 L 680 190", ms: 700, reactMs: FLASH_MS, target: "compare" },
  render: { path: "M 680 370 L 580 370", ms: 700, reactMs: FLASH_MS, target: "objects" },
  commit: { path: "M 900 280 L 1000 280", ms: 700, reactMs: FLASH_MS, target: "dom" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the handler's new and changed objects show. */
  writeAt: number
  compareAt: number
  /** When React's state marker lands. */
  stateAt: number
  domAt: number
  end: number
}

export function planScene(scene: ImmutableScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  if (scene.enters) {
    zoneAt.objects = LEAD_MS
    zoneAt.compare = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
  }

  let clickAt: number | undefined
  if (scene.handler) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const writeAt = cursor
  if (scene.handler) {
    cursor += WRITE_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const arrival = (kind: PacketKind) =>
    sent.packets.find((packet) => packet.kind === kind)?.arrive

  const compareAt = arrival("setState") ?? cursor
  const stateAt = arrival("render") ?? cursor
  const domAt = arrival("commit") ?? cursor
  const end = Math.max(
    sent.end,
    writeAt + WRITE_MS,
    stateAt + WRITE_MS,
    compareAt + FLASH_MS,
    domAt + FLASH_MS
  )

  return { packets: sent.packets, zoneAt, clickAt, writeAt, compareAt, stateAt, domAt, end }
}
