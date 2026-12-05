/**
 * Stage model for "State as a snapshot": a Zone for the state React keeps, a
 * Zone with one card per render, and the browser. A `render` Packet carries the
 * kept value into a new card, a `setState` Packet carries a value for the next
 * render back, and a `commit` Packet updates the page.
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

export type PacketKind = "render" | "setState" | "commit"

export type ZoneId = "memory" | "renders" | "dom"

/** What one call of the component made. */
export type Render = {
  number: number
  count: number
  /** Shows the handler as written, before its state values are filled in. */
  asWritten?: boolean
}

export type SnapshotScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  component: "Counter" | "DelayedCounter"
  packets: PacketKind[]
  /** A click on the page's button starts the Step. */
  click?: boolean
  /** The state React keeps. `from` swaps during the Step; `next` is asked for. */
  state: { value: number; from?: number; next?: number }
  /** Oldest first; the last one is on the page once committed. */
  renders: Render[]
  /** The render whose handler is running or was scheduled. */
  running?: number
  dom: {
    count: number
    from?: number
    /** The value an alert box shows. */
    alert?: number
    timer?: "waiting" | "fired"
  }
  focus?: ZoneId
  recap?: boolean
}

/** A render's click handler, with `count` filled in unless it's shown as written. */
export function handlerLines(delayed: boolean, count?: number): string[] {
  const read = count ?? "count"
  const alert = `alert(${read});`
  return [
    `setCount(${read} + 1);`,
    ...(delayed ? ["setTimeout(() => {", `  ${alert}`, "}, 3000);"] : [alert]),
  ]
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  memory: { x: 20, y: 60, w: 210, h: 440 },
  renders: { x: 330, y: 60, w: 550, h: 440 },
  dom: { x: 980, y: 60, w: 210, h: 440 },
}

/** Gap between a render card's parts building in. */
export const LINE_STAGGER_MS = 90
/** The most parts a render card builds one after another. */
const MAX_LINES = 7
const FLASH_MS = 1100

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  render: {
    path: "M 230 200 L 330 200",
    ms: 700,
    reactMs: MAX_LINES * LINE_STAGGER_MS + ENTRANCE_MS,
    target: "renders",
  },
  setState: { path: "M 330 360 L 230 360", ms: 700, reactMs: FLASH_MS, target: "memory" },
  commit: { path: "M 880 280 L 980 280", ms: 700, reactMs: FLASH_MS, target: "dom" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When a new render card builds in. */
  rendersAt: number
  stateAt: number
  domAt: number
  /** When the timer starts waiting, or fires. */
  timerAt?: number
  alertAt?: number
  end: number
}

export function planScene(scene: SnapshotScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  if (scene.enters) {
    zoneAt.memory = LEAD_MS
    zoneAt.renders = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
  }

  let clickAt: number | undefined
  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const arrival = (kind: PacketKind) =>
    sent.packets.find((packet) => packet.kind === kind)?.arrive

  const rendersAt = arrival("render") ?? cursor
  const stateAt = arrival("setState") ?? arrival("render") ?? cursor
  const domAt = arrival("commit") ?? cursor
  // A timer fires, and an alert opens, once everything sent this Step has landed.
  const alertAt = scene.dom.alert === undefined ? undefined : sent.end
  const timerAt =
    scene.dom.timer === undefined
      ? undefined
      : scene.dom.timer === "fired"
        ? sent.end
        : (arrival("setState") ?? cursor)

  const end = Math.max(
    sent.end,
    rendersAt + MAX_LINES * LINE_STAGGER_MS + ENTRANCE_MS,
    stateAt + FLASH_MS,
    domAt + FLASH_MS,
    (alertAt ?? 0) + ENTRANCE_MS,
    (timerAt ?? 0) + ENTRANCE_MS
  )

  return { packets: sent.packets, zoneAt, clickAt, rendersAt, stateAt, domAt, timerAt, alertAt, end }
}
