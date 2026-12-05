import {
  LAYOUT,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type NodeId,
  type PacketKind,
  type PaneMode,
  type ReRenderScene as Scene,
  type ZoneId,
} from "@/lib/lessons/why-a-component-re-renders/scene"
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

/** The two Connectors, each with the Packets that can ride it. */
const LINKS: PacketKind[][] = [["render", "setState"], ["commit"]]

export function ReRenderScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.enters ? plan.zoneAt : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {LINKS.map((kinds) => {
          const packet = plan.packets.find((sent) => kinds.includes(sent.kind))
          const kind = packet?.kind ?? kinds[0]
          return (
            <Connector
              key={kinds[0]}
              path={ROUTES[kinds[0]].path}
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

      <Zone box={ZONES.tree} label="Render tree" dimmed={dimmed("tree")} enterAt={opening?.tree}>
        <div className="px-[18px] pt-10">
          <NodeTree
            layout={LAYOUT}
            edgeLabel="renders"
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
  const marks: Partial<Record<NodeId, NodeMark>> = {}
  const { rendered = [], skipped = [], badges = {} } = scene.tree
  for (const { id } of LAYOUT.nodes) {
    const node = id as NodeId
    const tone = rendered.includes(node) ? "focus" : skipped.includes(node) ? "faded" : undefined
    const badge = badges[node]
    if (!tone && !badge) {
      continue
    }
    const before = previous?.tree
    const toneBefore = (tone === "focus" ? before?.rendered : before?.skipped)?.includes(node)
    // A removed badge has nothing to animate, so only an unchanged tone decides.
    const settled =
      (!tone || toneBefore) && (badge === undefined || before?.badges?.[node] === badge)
    const order = tone === "faded" ? skipped.indexOf(node) : Math.max(0, rendered.indexOf(node))
    marks[node] = { tone, badge, at: settled ? SETTLED : at + order * TREE_STAGGER_MS }
  }
  return marks as Record<string, NodeMark>
}

type Row = { text: string; note?: string }

const PANES: Record<PaneMode, { title: string; rows: Row[] }> = {
  reasons: {
    title: "why render?",
    rows: [
      { text: "first render" },
      { text: "state update", note: "own or above" },
    ],
  },
  root: {
    title: "trigger: first render",
    rows: [
      { text: "createRoot(node)" },
      { text: "root.render(<App />)" },
    ],
  },
  firstCommit: {
    title: "commit",
    rows: [
      { text: "create DOM nodes", note: "in render" },
      { text: "appendChild()", note: "in commit" },
    ],
  },
  click: {
    title: "trigger: state update",
    rows: [{ text: "setIndex(1)", note: "in Gallery" }],
  },
  restart: {
    title: "where rendering starts",
    rows: [
      { text: "first render", note: "root" },
      { text: "this update", note: "Gallery" },
    ],
  },
  cascade: {
    title: "Gallery returns",
    rows: [
      { text: "<Photo number={2} />" },
      { text: "<Caption />" },
    ],
  },
  props: {
    title: "props, then and now",
    rows: [
      { text: "Photo", note: "1 → 2" },
      { text: "Caption", note: "none → none" },
    ],
  },
  compare: {
    title: "against last render",
    rows: [
      { text: "<button>", note: "same" },
      { text: "<p>", note: "number differs" },
      { text: "<small>", note: "same" },
    ],
  },
  recap: {
    title: "trigger → render → commit",
    rows: [
      { text: "trigger", note: "first or state" },
      { text: "render", note: "recursive" },
      { text: "commit", note: "differences" },
    ],
  },
}

/** The Entrance for the `order`th node of a group that starts building at `at`. */
function entrance(at: number | undefined, order: number) {
  return {
    className: at === undefined ? undefined : stageStyles.enterRow,
    style: delay(at === undefined ? undefined : at + order * ROW_STAGGER_MS),
  }
}

function TriggerPane({ scene, previous, plan }: PaneProps) {
  const { title, rows } = PANES[scene.pane]
  const at = previous?.pane === scene.pane ? undefined : plan.paneAt
  const heading = entrance(at, 0)

  // A new mode remounts, so it builds in again.
  return (
    <div key={scene.pane} className="flex h-full flex-col px-4 pt-4">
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
  const { photo, from } = scene.dom
  if (photo === undefined) {
    const motion = entrance(previous ? undefined : plan.zoneAt.dom, 0)
    return (
      <div className="grid h-full place-items-center p-3">
        <div
          className={cn(
            "grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 font-mono text-[13px] text-muted-foreground",
            motion.className
          )}
          style={motion.style}
        >
          empty
        </div>
      </div>
    )
  }

  const at = previous?.dom.photo === undefined ? plan.domAt : undefined
  const changes = from !== undefined
  const nodes = [
    <span key="h1" className="font-semibold text-heading">
      Sculptures
    </span>,
    <span key="button" className="relative self-center">
      <span className={cn(stageStyles.chip, "h-8")}>Next</span>
      {plan.clickAt !== undefined && <Click at={plan.clickAt} />}
    </span>,
    <span
      key="p"
      className={cn("rounded px-1 font-semibold", changes && stageStyles.flash)}
      style={delay(changes ? plan.domAt : undefined)}
    >
      Photo{" "}
      {changes ? <Swap from={from} to={photo} at={plan.domAt} /> : photo}
    </span>,
    <span key="small" className="text-[11px] text-muted-foreground">
      Press Next to see more
    </span>,
  ]

  return (
    <div className="flex h-full flex-col gap-3 px-3 pt-4 text-center font-mono text-[13px]">
      {nodes.map((node, index) => {
        const motion = entrance(at, index)
        return (
          <div
            key={index}
            className={cn(
              "flex min-h-12 flex-col justify-center rounded-lg border border-line bg-surface-1 px-2 py-1",
              motion.className
            )}
            style={motion.style}
          >
            {node}
          </div>
        )
      })}
    </div>
  )
}

export function ReRenderLegend() {
  return (
    <PacketLegend
      items={[
        { label: "render", color: PACKET_COLORS.render },
        { label: "setState", color: PACKET_COLORS.setState },
        { label: "commit", color: PACKET_COLORS.commit },
      ]}
    />
  )
}
