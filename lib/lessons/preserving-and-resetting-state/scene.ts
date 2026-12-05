/**
 * Stage model for "Preserving & resetting state": a Zone saying what happened,
 * a Zone drawing the UI tree with the state React holds at each position, and
 * the Real DOM. A `setState` Packet carries the update to the tree; a `commit`
 * Packet carries changes on to the DOM.
 */

import {
  CLICK_MS,
  CONNECTOR_SETTLE_MS,
  ENTRANCE_MS,
  LEAD_MS,
  OPENING_STAGGER_MS,
  openingEnd,
  sendPackets,
  type PlannedPacket,
  type Route,
} from "@/lib/stage/timeline"
import { layoutTree, treeBuildMs, type TreeLayout } from "@/lib/stage/tree"

export type PacketKind = "setState" | "commit"

export type ZoneId = "trigger" | "tree" | "dom"

/** What sits in one child position of the `div`. */
export type Slot =
  | {
      type: "Counter"
      person: string
      score: number
      key?: string
      /** Which `Counter` function this is, when each render defines its own. */
      definition?: number
    }
  | { type: "p" }
  | { type: "false" }

/**
 * What React matches state by: the position under the parent, the type there,
 * and the key if there is one.
 */
export function slotId(slot: Slot, position: number): string {
  const counter = slot.type === "Counter" ? slot : undefined
  return [position, slot.type, counter?.key ?? "", counter?.definition ?? ""].join(":")
}

/** The score each `Counter` in `after` holds once React has matched it with `before`. */
export function scoresAfter(before: Slot[], after: Slot[]): (number | undefined)[] {
  const held = new Map(
    before.map((slot, position) => [
      slotId(slot, position),
      slot.type === "Counter" ? slot.score : undefined,
    ])
  )
  return after.map((slot, position) =>
    slot.type === "Counter" ? (held.get(slotId(slot, position)) ?? 0) : undefined
  )
}

export const TREE_SIZE = { width: 460, height: 340 }

/** The UI tree for a `div` holding `slots` followed by the button. */
export function uiTree(slots: Slot[]): TreeLayout {
  return layoutTree(
    {
      id: "Scoreboard",
      label: "Scoreboard",
      children: [
        {
          id: "div",
          label: "div",
          children: [
            ...slots.map((slot, position) => ({
              id: slotId(slot, position),
              label: slot.type,
              detail:
                slot.type === "Counter" && slot.key ? `key="${slot.key}"` : undefined,
              optional: slot.type === "false",
            })),
            { id: "button", label: "button" },
          ],
        },
      ],
    },
    TREE_SIZE
  )
}

export type Row = { text: string; note?: string }

export type PreserveScene = {
  /** The Lesson's opening Step, where the whole Stage builds in. */
  enters?: boolean
  /** A click starts the Step: on the first Counter, or on Next player. */
  click?: "score" | "next"
  packets: PacketKind[]
  pane: { title: string; rows: Row[] }
  /** The `div`'s children before this Step's update, when it makes one. */
  before?: Slot[]
  slots: Slot[]
  focus?: ZoneId
}

export const WORLD = { width: 1210, height: 550 }

export const ZONES: Record<ZoneId, { x: number; y: number; w: number; h: number }> = {
  trigger: { x: 20, y: 60, w: 330, h: 440 },
  tree: { x: 440, y: 60, w: 500, h: 440 },
  dom: { x: 1030, y: 60, w: 160, h: 440 },
}

/** Gap between rows building in. */
export const ROW_STAGGER_MS = 120
const MARK_MS = 700
const FLASH_MS = 1100
/** The most rows the left Zone or the Real DOM builds one after another. */
const MAX_ROWS = 4
const ROWS_MS = (MAX_ROWS - 1) * ROW_STAGGER_MS + ENTRANCE_MS
/** Scoreboard, div, two positions and the button. */
const MAX_NODES = 5

export const ROUTES: Record<PacketKind, Route<ZoneId>> = {
  setState: { path: "M 350 280 L 440 280", ms: 700, reactMs: treeBuildMs(MAX_NODES), target: "tree" },
  commit: { path: "M 940 280 L 1030 280", ms: 700, reactMs: FLASH_MS, target: "dom" },
}

export type ScenePlan = {
  packets: PlannedPacket<PacketKind>[]
  zoneAt: Partial<Record<ZoneId, number>>
  clickAt?: number
  /** When the left Zone's rows start building in. */
  paneAt: number
  /** When the tree changes. */
  treeAt: number
  /** When the Real DOM changes. */
  domAt: number
  end: number
}

export function planScene(scene: PreserveScene): ScenePlan {
  const zoneAt: ScenePlan["zoneAt"] = {}
  let cursor = LEAD_MS
  let end = LEAD_MS
  if (scene.enters) {
    zoneAt.trigger = LEAD_MS
    zoneAt.tree = LEAD_MS + OPENING_STAGGER_MS
    zoneAt.dom = LEAD_MS + 2 * OPENING_STAGGER_MS
    cursor = openingEnd(LEAD_MS, 3)
    end = cursor
  }

  const paneAt = zoneAt.trigger ?? LEAD_MS
  end = Math.max(end, paneAt + ROWS_MS)

  let clickAt: number | undefined
  if (scene.click) {
    clickAt = cursor
    cursor += CLICK_MS
  }

  const sent = sendPackets(scene.packets, ROUTES, cursor)
  const treeAt =
    sent.arrivals.tree ??
    (zoneAt.tree === undefined ? LEAD_MS : zoneAt.tree + CONNECTOR_SETTLE_MS)
  const domAt = sent.arrivals.dom ?? zoneAt.dom ?? LEAD_MS
  if (sent.packets.length) {
    end = Math.max(end, sent.end)
  }
  end = Math.max(
    end,
    treeAt + Math.max(treeBuildMs(MAX_NODES), MARK_MS),
    domAt + Math.max(ROWS_MS, FLASH_MS)
  )

  return { packets: sent.packets, zoneAt, clickAt, paneAt, treeAt, domAt, end }
}
