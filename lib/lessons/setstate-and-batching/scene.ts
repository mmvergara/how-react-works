/**
 * Stage model for "setState and batching": an Event handler drops `setState`
 * Packets into the Update queue, then React works through the whole queue in
 * one `render` of the Component and one `commit` to the Real DOM.
 */

import {
  CLICK_MS,
  LEAD_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"

/** The two setLikes calls in the handler, then the single render and commit. */
export type PacketKind = "set1" | "set2" | "render" | "commit"

export type ZoneId = "handler" | "queue" | "component" | "dom"

/**
 * value: `setLikes(likes + 1)` twice.
 * updater: `setLikes((l) => l + 1)` twice.
 * timeout: the updater calls, inside a setTimeout.
 */
export type HandlerForm = "value" | "updater" | "timeout"

export type BatchScene = {
  packets: PacketKind[]
  /** Click the like button before anything else moves. */
  click?: boolean
  handler: { form: HandlerForm; enters?: boolean }
  queue: {
    /** pending: updates waiting. processed: worked through during the render. */
    status: "empty" | "pending" | "processed"
    /** `likes` when the updates were queued. */
    base: number
    /** Point out the value each update captured. */
    mark?: boolean
  }
  component: { likes: number; renders: number }
  dom: { likes: number }
  focus?: ZoneId
  recap?: boolean
}

export const PRODUCT = "Lamp"

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  handler: { x: 20, y: 125, w: 270, h: 290 },
  queue: { x: 360, y: 125, w: 250, h: 290 },
  component: { x: 680, y: 125, w: 220, h: 290 },
  dom: { x: 970, y: 125, w: 220, h: 290 },
}

const MID_Y = 270

/** Gap between the queued updates being worked through. */
export const PROCESS_STAGGER_MS = 450
const PROCESS_MS = 2 * PROCESS_STAGGER_MS + 500
const FLASH_MS = 1100

const SET_ROUTE = { path: `M 290 ${MID_Y} L 360 ${MID_Y}`, ms: 650, reactMs: 350, target: "queue" } as const

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  set1: SET_ROUTE,
  set2: SET_ROUTE,
  render: { path: `M 610 ${MID_Y} L 680 ${MID_Y}`, ms: 650, reactMs: 900, target: "component" },
  commit: { path: `M 900 ${MID_Y} L 970 ${MID_Y}`, ms: 650, reactMs: 900, target: "dom" },
}

/** What each queued update leaves `likes` at, in order. */
export function queueResults(form: HandlerForm, base: number) {
  return form === "value" ? [base + 1, base + 1] : [base + 1, base + 2]
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When each setLikes call lands in the queue. */
  queuedAt: number[]
  /** When the queue starts being worked through. */
  processAt?: number
  markAt?: number
  end: number
}

export function planScene(scene: BatchScene): ScenePlan {
  let cursor = LEAD_MS
  let end = cursor
  const zoneAt: ScenePlan["zoneAt"] = {}
  let clickAt: number | undefined
  let processAt: number | undefined
  let markAt: number | undefined

  if (scene.handler.enters && !scene.packets.length) {
    zoneAt.handler = cursor
    end = openingEnd(cursor, 4)
  }

  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
    end = cursor
  }

  const sets = scene.packets.filter((kind) => kind === "set1" || kind === "set2")
  const rest = scene.packets.filter((kind) => kind === "render" || kind === "commit")

  const queued = sendPackets(sets, ROUTES, cursor)
  if (sets.length) {
    cursor = queued.end
    end = cursor
  }

  // useState works through the queue while the component renders, so the queue settles first.
  if (rest.includes("render")) {
    processAt = cursor
    cursor += PROCESS_MS
  }

  const sent = sendPackets(rest, ROUTES, cursor)
  for (const packet of sent.packets) {
    zoneAt[ROUTES[packet.kind].target] = packet.arrive
  }
  if (rest.length) {
    cursor = sent.end
    end = cursor
  }

  if (scene.queue.mark) {
    markAt = cursor
    end = Math.max(end, markAt + FLASH_MS)
  }

  return {
    packets: [...queued.packets, ...sent.packets],
    zoneAt,
    clickAt,
    queuedAt: queued.packets.map((packet) => packet.arrive),
    processAt,
    markAt,
    end,
  }
}
