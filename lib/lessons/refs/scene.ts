/**
 * Stage model for "Refs": a Zone for the component call, a Zone for the hook
 * list React keeps for it, and the Real DOM. A `render` Packet carries the
 * call's values back into the component; a `commit` Packet updates the DOM;
 * an `attach` Packet carries the created DOM node into the ref's `current`.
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

export type PacketKind = "render" | "commit" | "attach"

export type ZoneId = "component" | "memory" | "dom"

/** One line of the call: what the code says, and what it produced. */
export type Row = { text: string; note?: string; tone?: "bad" | "muted" }

/** One entry in the hook list. With `from`, its value swaps during the Step. */
export type Slot = { name: string; value: string; from?: string; note?: string }

export type RefsScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** A click on the Focus button starts the Step. */
  click?: boolean
  packets: PacketKind[]
  /** A new title means the component ran again, so its rows build in. */
  component: { title: string; rows: Row[] }
  /** The hook list React keeps for this call, one entry per Hook call. */
  memory: { title: string; slots: Slot[] }
  dom: {
    /** The input has focus. */
    focused?: boolean
    /** Flash the input, e.g. when its node is first attached to the ref. */
    attach?: boolean
  }
  focus?: ZoneId
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  component: { x: 20, y: 60, w: 450, h: 440 },
  memory: { x: 570, y: 60, w: 330, h: 440 },
  dom: { x: 990, y: 60, w: 200, h: 440 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
const FLASH_MS = 1100
/** The most rows the left Zone shows one after another. */
const MAX_ROWS = 3
/** The most entries the hook list shows one after another. */
const MAX_SLOTS = 2
const ROWS_MS = (MAX_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS
const SLOTS_MS = (MAX_SLOTS - 1) * ROW_STAGGER_MS + ENTRANCE_MS

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: { path: "M 570 240 L 470 240", ms: 700, reactMs: ROWS_MS, target: "component" },
  commit: { path: "M 900 370 L 990 370", ms: 700, reactMs: FLASH_MS, target: "dom" },
  attach: { path: "M 990 465 L 900 465", ms: 700, reactMs: SLOTS_MS, target: "memory" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the component's rows change. */
  componentAt: number
  /** When a ref's `current` changes. */
  memoryAt: number
  /** When the DOM changes, including the focus moving. */
  domAt: number
  end: number
}

export function planScene(scene: RefsScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  let end = LEAD_MS
  if (scene.enters) {
    zoneAt.component = LEAD_MS
    zoneAt.memory = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
    // The hook list builds in after its Zone starts arriving.
    end = Math.max(cursor, zoneAt.memory + SLOTS_MS)
  }

  const buildComponentAt = zoneAt.component ?? LEAD_MS
  const buildMemoryAt = zoneAt.memory ?? LEAD_MS
  const buildDomAt = zoneAt.dom ?? LEAD_MS

  let clickAt: number | undefined
  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const rendered = sent.arrivals.component
  const committed = sent.arrivals.dom
  const attached = sent.arrivals.memory

  // A click changes the panes once its animation has landed.
  const componentAt =
    rendered ?? (clickAt !== undefined ? cursor : sent.packets[0]?.start ?? buildComponentAt)
  const domAt = committed ?? (clickAt !== undefined ? cursor : buildDomAt)
  const memoryAt = attached ?? (clickAt !== undefined ? cursor : buildMemoryAt)

  end = Math.max(
    end,
    componentAt + ROWS_MS,
    memoryAt + Math.max(SLOTS_MS, FLASH_MS),
    domAt + Math.max(ROWS_MS, FLASH_MS)
  )
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }

  return { packets: sent.packets, zoneAt, clickAt, componentAt, memoryAt, domAt, end }
}
