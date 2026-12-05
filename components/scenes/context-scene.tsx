import {
  LAYOUT,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type ContextScene as Scene,
  type NodeId,
  type PacketKind,
  type ZoneId,
} from "@/lib/lessons/context/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { TREE_STAGGER_MS } from "@/lib/stage/tree"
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

export function ContextScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.enters ? plan.zoneAt : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)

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
        <div className="px-[18px] pt-5">
          <NodeTree
            layout={LAYOUT}
            edgeLabel="has"
            enterAt={opening && (opening.tree ?? 0) + CONNECTOR_SETTLE_MS}
            marks={marksFor(scene, previous, plan.markAt)}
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

/** Lights up what is new in this Step; marks carried over are already in place. */
function marksFor(scene: Scene, previous: Scene | undefined, at: number) {
  const marks: Record<string, NodeMark> = {}
  const { lit = [], skipped = [], badges = {} } = scene.tree
  for (const { id } of LAYOUT.nodes) {
    const node = id as NodeId
    const tone = lit.includes(node) ? "focus" : skipped.includes(node) ? "faded" : undefined
    const badge = badges[node]
    if (!tone && !badge) {
      continue
    }
    const before = previous?.tree
    const toneBefore = (tone === "focus" ? before?.lit : before?.skipped)?.includes(node)
    // A removed badge has nothing to animate, so only an unchanged tone decides.
    const settled =
      (!tone || toneBefore) && (badge === undefined || before?.badges?.[node] === badge)
    const order = tone === "faded" ? skipped.indexOf(node) : Math.max(0, lit.indexOf(node))
    marks[node] = { tone, badge, at: settled ? SETTLED : at + order * TREE_STAGGER_MS }
  }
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
  const { theme, from } = scene
  const opening = previous ? undefined : plan.zoneAt.dom
  const first = entrance(opening, 0)
  const second = entrance(opening, 1)
  const box =
    "relative flex min-h-12 flex-col items-center justify-center rounded-lg border border-line bg-surface-1 px-2 py-1"

  return (
    <div className="flex h-full flex-col gap-3 px-3 pt-4 text-center font-mono text-[13px]">
      <div className={cn(box, first.className)} style={first.style}>
        Dark mode
        {scene.click && <Click at={plan.clickAt!} />}
      </div>
      <div className={cn(box, second.className)} style={second.style}>
        <span
          className={cn("rounded px-1 font-semibold text-heading", from && stageStyles.flash)}
          style={delay(from ? plan.domAt : undefined)}
        >
          Settings
        </span>
        <span className="text-[11px] text-muted-foreground">
          class: {from ? <Swap from={from} to={theme} at={plan.domAt} /> : theme}
        </span>
      </div>
    </div>
  )
}

export function ContextLegend() {
  return (
    <PacketLegend
      items={[
        { label: "setState", color: PACKET_COLORS.setState },
        { label: "commit", color: PACKET_COLORS.commit },
      ]}
    />
  )
}
