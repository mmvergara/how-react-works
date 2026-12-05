import {
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  slotId,
  uiTree,
  type PacketKind,
  type PreserveScene as Scene,
  type Slot,
  type ZoneId,
} from "@/lib/lessons/preserving-and-resetting-state/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { cn } from "@/lib/utils"

import { NodeTree, type NodeMark } from "./stage/node-tree"
import {
  Click,
  Connector,
  ConnectorLayer,
  PACKET_COLORS,
  Packet,
  PacketLegend,
  PaneTitle,
  SETTLED,
  StageWorld,
  Swap,
  Zone,
  delay,
  dimState,
  stageStyles,
} from "./stage/stage"

type Plan = ReturnType<typeof planScene>
type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

const LINKS: PacketKind[] = ["setState", "commit"]

/** The tree on screen before this Step changes anything. */
const carried = (scene: Scene, previous?: Scene) =>
  previous && (scene.before ?? previous.slots)

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function PreserveScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.enters ? plan.zoneAt : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)
  const before = carried(scene, previous)
  // A Step that starts from another version of the tree builds it in at once.
  const restarts = previous && scene.before && !same(scene.before, previous.slots)
  const builds = opening || (previous && !same(previous.slots, scene.slots))

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {LINKS.map((kind) => {
          const packet = plan.packets.find((sent) => sent.kind === kind)
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={PACKET_COLORS[kind]}
              active={packet !== undefined}
              activeAt={packet?.start}
              appearAt={
                opening && (opening.dom ?? 0) + OPENING_STAGGER_MS + CONNECTOR_SETTLE_MS
              }
            />
          )
        })}
      </ConnectorLayer>

      <Zone
        box={ZONES.trigger}
        label="What happened"
        dimmed={dimmed("trigger")}
        enterAt={opening?.trigger}
      >
        <TriggerPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone box={ZONES.tree} label="UI tree" dimmed={dimmed("tree")} enterAt={opening?.tree}>
        <div className="px-[18px] pt-10">
          <NodeTree
            layout={uiTree(scene.slots)}
            previous={before && uiTree(before)}
            edgeLabel="has"
            enterAt={builds || restarts ? plan.treeAt : undefined}
            marks={marksFor(scene, previous, plan.treeAt)}
          />
        </div>
      </Zone>

      <Zone box={ZONES.dom} label="Real DOM" dimmed={dimmed("dom")} enterAt={opening?.dom}>
        <DomPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      {plan.packets.map((packet) => (
        <Packet
          key={packet.kind}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={PACKET_COLORS[packet.kind]}
          label={packet.kind}
        />
      ))}
    </StageWorld>
  )
}

/** Badges each Counter with its person and the state React holds for it. */
function marksFor(scene: Scene, previous: Scene | undefined, at: number) {
  const marks: Record<string, NodeMark> = {}
  scene.slots.forEach((slot, position) => {
    const id = slotId(slot, position)
    if (slot.type === "false") {
      marks[id] = { tone: "faded", at: SETTLED }
    }
    if (slot.type !== "Counter") {
      return
    }
    const old = previous?.slots[position]
    marks[id] = {
      tone: "focus",
      badge: `${slot.person}, score ${slot.score}`,
      at: same(old, slot) ? SETTLED : at,
    }
  })
  return marks
}

/** The Entrance for the `order`th node of a group that starts building at `at`. */
function entrance(at: number | undefined, order: number) {
  return {
    className: at === undefined ? undefined : stageStyles.enterRow,
    style: delay(at === undefined ? undefined : at + order * ROW_STAGGER_MS),
  }
}

function TriggerPane({ scene, previous, plan }: PaneProps) {
  const { title, rows } = scene.pane
  const at = previous?.pane.title === title ? undefined : plan.paneAt
  const heading = entrance(at, 0)

  // A new title remounts, so it builds in again.
  return (
    <div key={title} className="flex h-full flex-col px-4 pt-4">
      <div {...heading}>
        <PaneTitle>{title}</PaneTitle>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const motion = entrance(at, index + 1)
          return (
            <div
              key={row.text}
              className={cn(
                "flex min-h-9 items-center gap-2 rounded-lg border border-line bg-surface-1 px-2.5 font-mono text-[12px] whitespace-nowrap",
                motion.className
              )}
              style={motion.style}
            >
              <span className="text-heading">{row.text}</span>
              {row.note && <span className="ml-auto text-muted-foreground">{row.note}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DomPane({ scene, previous, plan }: PaneProps) {
  const find = (slots?: Slot[]) => slots?.find((slot) => slot.type !== "false")
  const shown = find(scene.slots)!
  const old = find(scene.before)
  const text = (slot: Slot) =>
    slot.type === "Counter" ? `${slot.person}: ${slot.score}` : "Break"
  const changes = old !== undefined && text(old) !== text(shown)
  const opening = previous ? undefined : plan.zoneAt.dom
  const first = entrance(opening, 0)
  const second = entrance(opening, 1)
  const box =
    "relative flex min-h-12 items-center justify-center rounded-lg border border-line bg-surface-1 px-2 py-1"

  return (
    <div className="flex h-full flex-col gap-3 px-3 pt-4 text-center font-mono text-[13px]">
      <div className={cn(box, first.className)} style={first.style}>
        <span
          className={cn("rounded px-1 font-semibold text-heading", changes && stageStyles.flash)}
          style={delay(changes ? plan.domAt : undefined)}
        >
          {changes ? <Swap from={text(old)} to={text(shown)} at={plan.domAt} /> : text(shown)}
        </span>
        {scene.click === "score" && <Click at={plan.clickAt!} />}
      </div>
      <div className={cn(box, second.className)} style={second.style}>
        Next player
        {scene.click === "next" && <Click at={plan.clickAt!} />}
      </div>
    </div>
  )
}

export function PreserveLegend() {
  return (
    <PacketLegend
      items={[
        { label: "setState", color: PACKET_COLORS.setState },
        { label: "commit", color: PACKET_COLORS.commit },
      ]}
    />
  )
}
