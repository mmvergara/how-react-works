/**
 * Stage model for "useEffect timing": a Zone for the component call, the DOM it
 * commits, the browser's paint, and the Effect. A `commit` Packet carries the
 * render's output into the DOM, a `paint` Packet updates the visible page, and
 * an `effect` Packet leaves only after that paint has finished.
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

export type PacketKind = "commit" | "paint" | "effect"

export type ZoneId = "component" | "dom" | "browser" | "effect"

/** One line of the call: what the code says, and what it produced. */
export type Row = { text: string; note?: string; tone?: "bad" | "muted" }

/** One line of the Effect's log, in the order React calls it. */
export type LogEntry = { kind: "connect" | "disconnect"; room: string }

export type UseEffectScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** A click on the page's Switch room button starts the Step. */
  click?: boolean
  packets: PacketKind[]
  /** A new title means the component ran again, so its rows build in. */
  component: { title: string; rows: Row[] }
  /** The node tree React committed. */
  dom: { roomId: string; nickname: string }
  /** The page the browser painted from those nodes. */
  browser: { roomId: string; nickname: string }
  effect: {
    /** The dependency array as written, e.g. "[roomId]". */
    deps: string
    /** The room the open connection points at. */
    room?: string
    /** Setup and cleanup calls, in order. */
    log?: LogEntry[]
    /** This render left every dependency unchanged, so React skipped the Effect. */
    skipped?: boolean
    /** A short note under the log. */
    callout?: string
    /** An alternative phase order, when a click lets React run the Effect first. */
    order?: "after-paint" | "before-paint"
  }
  focus?: ZoneId
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  component: { x: 20, y: 80, w: 280, h: 390 },
  dom: { x: 340, y: 80, w: 230, h: 390 },
  browser: { x: 615, y: 80, w: 230, h: 390 },
  effect: { x: 890, y: 80, w: 300, h: 390 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
/** The most rows the component Zone shows one after another. */
const MAX_ROWS = 3
const ROWS_MS = (MAX_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS
/** How long the browser takes to paint the committed page. */
const PAINT_MS = 1000
/** The most new log lines the Effect shows one after another. */
const MAX_LOG = 3
export const LOG_STAGGER_MS = 120
const EFFECT_MS = (MAX_LOG - 1) * LOG_STAGGER_MS + ENTRANCE_MS

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  commit: { path: "M 300 275 L 340 275", ms: 700, reactMs: ROWS_MS, target: "dom" },
  paint: { path: "M 570 275 L 615 275", ms: 700, reactMs: PAINT_MS, target: "browser" },
  effect: { path: "M 845 275 L 890 275", ms: 700, reactMs: EFFECT_MS, target: "effect" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the component's rows change, as the render starts. */
  renderAt: number
  /** When the DOM takes the committed changes. */
  commitAt: number
  /** When the browser paints the committed page. */
  paintAt: number
  /** When the Effect runs. */
  effectAt: number
  end: number
}

export function planScene(scene: UseEffectScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  let end = LEAD_MS
  if (scene.enters) {
    zoneAt.component = LEAD_MS
    zoneAt.dom = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.browser = LEAD_MS + 2 * OPENING_STAGGER_MS
    zoneAt.effect = LEAD_MS + 3 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 4)
    end = Math.max(cursor, zoneAt.effect + EFFECT_MS)
  }

  let clickAt: number | undefined
  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const arrival = (kind: PacketKind) =>
    sent.packets.find((packet) => packet.kind === kind)?.arrive

  const commitPacket = sent.packets.find((packet) => packet.kind === "commit")
  const renderAt =
    commitPacket?.start ?? (scene.enters ? zoneAt.component! : cursor)
  const commitAt = commitPacket?.arrive ?? (scene.enters ? zoneAt.dom! : cursor)
  const paintAt = arrival("paint") ?? (scene.enters ? zoneAt.browser! : cursor)
  const effectAt = arrival("effect") ?? (scene.enters ? zoneAt.effect! : cursor)

  end = Math.max(
    end,
    renderAt + ROWS_MS,
    paintAt + PAINT_MS,
    effectAt + EFFECT_MS,
    sent.end
  )

  return {
    packets: sent.packets,
    zoneAt,
    clickAt,
    renderAt,
    commitAt,
    paintAt,
    effectAt,
    end,
  }
}
