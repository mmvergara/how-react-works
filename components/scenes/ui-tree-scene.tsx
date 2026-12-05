import type { ReactNode } from "react"

import {
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  layoutFor,
  planScene,
  type Mark,
  type PaneMode,
  type UiTreeScene as Scene,
  type ZoneId,
} from "@/lib/lessons/your-ui-as-a-tree/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { TREE_STAGGER_MS } from "@/lib/stage/tree"
import { cn } from "@/lib/utils"

import { NodeTree, type NodeMark } from "./stage/node-tree"
import {
  Connector,
  ConnectorLayer,
  PACKET_COLORS,
  Packet,
  PacketLegend,
  PaneTitle,
  StageWorld,
  Zone,
  delay,
  dimState,
  stageStyles,
} from "./stage/stage"

export function UiTreeScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.opening
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)
  const packet = plan.packets[0]
  const modules = scene.tree === "modules"
  // The two kinds of tree share no nodes, so switching between them builds afresh.
  const sameKind = previous !== undefined && (previous.tree === "modules") === modules

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        <Connector
          path={ROUTES.render.path}
          color={PACKET_COLORS.render}
          active={packet !== undefined}
          activeAt={packet?.start}
          appearAt={
            opening ? plan.zoneAt.tree! + CONNECTOR_SETTLE_MS : undefined
          }
        />
      </ConnectorLayer>

      <Zone
        box={ZONES.code}
        label="In the code"
        dimmed={dimmed("code")}
        enterAt={opening ? plan.zoneAt.code : undefined}
      >
        {/* A new mode remounts, so it builds in again. */}
        <div key={scene.pane} className="flex h-full flex-col px-4 pt-4">
          <CodePane mode={scene.pane} at={plan.paneAt + (opening ? OPENING_STAGGER_MS : 0)} />
        </div>
      </Zone>

      <Zone
        box={ZONES.tree}
        label={modules ? "Module dependency tree" : "Render tree"}
        dimmed={dimmed("tree")}
        enterAt={opening ? plan.zoneAt.tree : undefined}
      >
        <div className="px-[18px] pt-8">
          <NodeTree
            key={modules ? "modules" : "render"}
            layout={layoutFor(scene.tree)}
            previous={sameKind ? layoutFor(previous.tree) : undefined}
            edgeLabel={modules ? "imports" : "renders"}
            enterAt={plan.treeAt}
            marks={marksFor(scene.mark, plan.markAt)}
          />
        </div>
      </Zone>

      {packet && (
        <Packet packet={packet} path={ROUTES.render.path} color={PACKET_COLORS.render} label="render" />
      )}
    </StageWorld>
  )
}

function marksFor(mark: Mark | undefined, at = 0): Record<string, NodeMark> {
  const focus = (order: number, badge?: string): NodeMark => ({
    tone: "focus",
    badge,
    at: at + order * TREE_STAGGER_MS,
  })
  switch (mark) {
    case "copyright":
      return { Generator: focus(0), Copyright: focus(1, "its child") }
    case "roles":
      return {
        App: focus(0, "root"),
        Generator: focus(1, "top-level"),
        title: focus(2, "leaf"),
        quote: focus(3, "leaf"),
        Copyright: focus(4, "leaf"),
      }
    case "beneath":
      return {
        App: { tone: "faded", at },
        title: { tone: "faded", at },
        Generator: focus(0),
        quote: focus(1, "beneath"),
        Copyright: focus(2, "beneath"),
      }
    case "differences":
      return {
        "inspirations.js": focus(0, "not a component"),
        "Copyright.js": focus(1, "under App.js"),
      }
    default:
      return {}
  }
}

type Row = { text: ReactNode; note?: string }

const PANES: Record<PaneMode, { title: string; rows: Row[] }> = {
  quote: {
    title: "data for this render",
    rows: [
      { text: "<App pick={0} />" },
      { text: "inspirations[0]" },
      { text: 'type: "quote"', note: "→ FancyText" },
    ],
  },
  returns: {
    title: "host elements returned",
    rows: [
      { text: "FancyText → <h1>" },
      { text: "InspirationGenerator → <p>" },
      { text: "FancyText → <h3>" },
      { text: "Copyright → <p>" },
      { text: "none of these tags is a node" },
    ],
  },
  children: {
    title: "App writes",
    rows: [
      { text: "<InspirationGenerator>" },
      { text: <span className="pl-4">&lt;Copyright /&gt;</span>, note: "children" },
      { text: "</InspirationGenerator>" },
      { text: "it renders {children}" },
    ],
  },
  color: {
    title: "data for this render",
    rows: [
      { text: "<App pick={1} />" },
      { text: "inspirations[1]" },
      { text: 'type: "color"', note: "→ Color" },
    ],
  },
  branches: {
    title: "the condition",
    rows: [
      { text: 'type === "quote"' },
      { text: "? <FancyText />", note: "quote" },
      { text: ": <Color />", note: "color" },
    ],
  },
  roles: {
    title: "by position",
    rows: [
      { text: "root", note: "rendered first" },
      { text: "top-level", note: "near the root" },
      { text: "leaf", note: "no child components" },
    ],
  },
  beneath: {
    title: "components beneath",
    rows: [
      { text: "InspirationGenerator", note: "2" },
      { text: "Copyright", note: "0" },
    ],
  },
  imports: {
    title: "import statements",
    rows: [
      { text: "App.js", note: "3 imports" },
      { text: "InspirationGenerator.js", note: "3" },
      { text: "FancyText.js", note: "imported twice" },
    ],
  },
  compare: {
    title: "Copyright",
    rows: [
      { text: "App.js", note: "imports it" },
      { text: "InspirationGenerator", note: "renders it" },
    ],
  },
  recap: {
    title: "which tree?",
    rows: [
      { text: "render tree", note: "renders" },
      { text: "module tree", note: "imports" },
    ],
  },
}

function CodePane({ mode, at }: { mode: PaneMode; at: number }) {
  const { title, rows } = PANES[mode]
  return (
    <>
      <div className={stageStyles.enterRow} style={delay(at)}>
        <PaneTitle>{title}</PaneTitle>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <div
            key={index}
            className={cn(
              "flex min-h-9 items-center gap-2 rounded-lg border border-line bg-surface-1 px-2.5 font-mono text-[12px] whitespace-nowrap",
              stageStyles.enterRow
            )}
            style={delay(at + index * ROW_STAGGER_MS)}
          >
            <span className="text-heading">{row.text}</span>
            {row.note && <span className="ml-auto text-muted-foreground">{row.note}</span>}
          </div>
        ))}
      </div>
    </>
  )
}

export function UiTreeLegend() {
  return <PacketLegend items={[{ label: "render", color: PACKET_COLORS.render }]} />
}
