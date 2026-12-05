/**
 * Shared timing for every Stage: Packets travel their routes one after another,
 * and each target Zone starts reacting when its Packet arrives.
 */

/** Pause before a Step's first motion, in ms. */
export const LEAD_MS = 250
/** How long a node's Entrance takes to settle. */
export const ENTRANCE_MS = 700
/** How long a simulated click takes before anything reacts to it. */
export const CLICK_MS = 700
/** On a Lesson's opening Step, Zones arrive one after another this far apart. */
export const OPENING_STAGGER_MS = 120
/** On the opening Step, how long after a Zone starts arriving its Connectors fade in. */
export const CONNECTOR_SETTLE_MS = 400
export const CONNECTOR_FADE_MS = 500

export type Route<Target extends string> = {
  /** SVG path in world coordinates, shared by the Connector and its Packet. */
  path: string
  ms: number
  /** Time the target Zone needs to finish reacting to the Packet. */
  reactMs: number
  target: Target
}

export type PlannedPacket<Kind extends string> = {
  kind: Kind
  start: number
  ms: number
  arrive: number
}

/**
 * Sends `kinds` along their routes in order, starting at `cursor`. Returns each
 * Packet's timing, when each target first gets hit, and when the last target
 * has finished reacting.
 */
export function sendPackets<Kind extends string, Target extends string>(
  kinds: readonly Kind[],
  routes: Record<Kind, Route<Target>>,
  cursor: number
) {
  const arrivals: Partial<Record<Target, number>> = {}
  const packets: PlannedPacket<Kind>[] = kinds.map((kind) => {
    const route = routes[kind]
    const start = cursor
    const arrive = start + route.ms
    arrivals[route.target] ??= arrive
    cursor = arrive + route.reactMs
    return { kind, start, ms: route.ms, arrive }
  })
  return { packets, arrivals, end: cursor }
}

/** When an opening Step has fully landed, given how many Zones stagger in. */
export function openingEnd(start: number, zoneCount: number) {
  return (
    start +
    (zoneCount - 1) * OPENING_STAGGER_MS +
    Math.max(ENTRANCE_MS, CONNECTOR_SETTLE_MS + CONNECTOR_FADE_MS)
  )
}
