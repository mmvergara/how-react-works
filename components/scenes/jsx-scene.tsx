import type { CSSProperties, ReactNode } from "react"
import { BanIcon } from "lucide-react"

import {
  BUILD_GROUP_MS,
  CAPTION_SPOTS,
  LINE_STAGGER_MS,
  ORDER_STAGGER_MS,
  PACKET_LABELS,
  ROUTES,
  WORLD,
  ZONES,
  planScene,
  type JsxScene as Scene,
  type PacketKind,
  type ZoneId,
} from "@/lib/lessons/jsx-to-elements/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { cn } from "@/lib/utils"

import {
  Connector,
  ConnectorLayer,
  PACKET_COLORS,
  Packet,
  PacketLegend,
  PaneTitle,
  StageWorld,
  Zone as StageZone,
  delay,
  dimState as stageDimState,
  stageStyles,
} from "./stage/stage"
import styles from "./jsx-scene.module.css"

type Line = {
  text: string
  indent: number
  /** Build group: nested elements are built from the inside out. */
  group?: number
  /** Call-order badge shown beside a compiled call. */
  order?: number
}

const JSX_LINES: Line[] = [
  { text: '<li key={p.id} className="row">', indent: 0 },
  { text: "<span>{p.name}</span>", indent: 1 },
  { text: "<button>♥ {likes[i]}</button>", indent: 1 },
  { text: "</li>", indent: 0 },
]

const COMPILED_LINES: Line[] = [
  { text: 'jsxs("li", {', indent: 0, order: 3 },
  { text: 'className: "row",', indent: 1 },
  { text: "children: [", indent: 1 },
  { text: 'jsx("span", { children: p.name }),', indent: 2, order: 1 },
  { text: 'jsxs("button", {', indent: 2, order: 2 },
  { text: 'children: ["♥ ", likes[i]],', indent: 3 },
  { text: "}),", indent: 2 },
  { text: "],", indent: 1 },
  { text: "}, p.id);", indent: 0 },
]

const HEAD_LINES: Line[] = [
  { text: "{", indent: 0, group: 3 },
  { text: "$$typeof:", indent: 1, group: 3 },
  { text: "Symbol(react.transitional.element),", indent: 2, group: 3 },
  { text: 'type: "li",', indent: 1, group: 3 },
  { text: 'key: "desk",', indent: 1, group: 3 },
  { text: "props: {", indent: 1, group: 3 },
  { text: 'className: "row",', indent: 2, group: 3 },
]

const TAIL_LINES: Line[] = [
  { text: "},", indent: 1, group: 3 },
  { text: "}", indent: 0, group: 3 },
]

const OBJECT_LINES: Record<"collapsed" | "nested" | "json", Line[]> = {
  collapsed: [
    ...HEAD_LINES,
    { text: "children: [{…}, {…}],", indent: 2, group: 3 },
    ...TAIL_LINES,
  ],
  nested: [
    ...HEAD_LINES,
    { text: "children: [", indent: 2, group: 3 },
    { text: '{ type: "span",', indent: 3, group: 1 },
    { text: '  props: { children: "Desk" } },', indent: 3, group: 1 },
    { text: '{ type: "button",', indent: 3, group: 2 },
    { text: '  props: { children: ["♥ ", 8] } },', indent: 3, group: 2 },
    { text: "],", indent: 2, group: 3 },
    ...TAIL_LINES,
  ],
  json: [
    { text: "{", indent: 0 },
    { text: 'type: "span",', indent: 1 },
    { text: "props: {", indent: 1 },
    { text: "children: {", indent: 2 },
    { text: "// from JSON: no $$typeof", indent: 3 },
    { text: 'type: "div",', indent: 3 },
    { text: "props: {", indent: 3 },
    { text: "dangerouslySetInnerHTML: {", indent: 4 },
    { text: '__html: "<img onerror=…>"', indent: 5 },
    { text: "} } },", indent: 4 },
    { text: "},", indent: 1 },
    { text: "}", indent: 0 },
  ],
}

const TOKEN = /("[^"]*"|\bjsxs?\b|\$\$typeof|Symbol\([^)]*\)|<\/?[a-z]+|\/\/.*$)/

/** Light syntax colouring: strings, jsx calls, tags, the element symbol and comments. */
function Code({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN).map((piece, index) => {
        if (index % 2 === 0) {
          return piece
        }
        const tone = piece.startsWith('"')
          ? "text-positive"
          : piece.startsWith("//")
            ? "text-muted-foreground italic"
            : piece.startsWith("$$") || piece.startsWith("Symbol")
              ? "text-fuchsia"
              : "text-primary"
        return (
          <span key={index} className={tone}>
            {piece}
          </span>
        )
      })}
    </>
  )
}

/** When each line pops in: build groups go one after another, lines within a group stagger. */
function lineDelays(lines: Line[], enterAt: number) {
  const seen = new Map<number, number>()
  return lines.map((line) => {
    const group = line.group ?? 1
    const index = seen.get(group) ?? 0
    seen.set(group, index + 1)
    return enterAt + (group - 1) * BUILD_GROUP_MS + index * LINE_STAGGER_MS
  })
}

function CodeLines({
  lines,
  enterAt,
  orderAt,
}: {
  lines: Line[]
  enterAt?: number
  orderAt?: number
}) {
  const delays = enterAt === undefined ? undefined : lineDelays(lines, enterAt)
  return (
    <div className="font-mono text-[12.5px] leading-[22px] text-heading">
      {lines.map((line, index) => {
        return (
          <div
            key={index}
            className={cn(
              "flex items-center whitespace-pre",
              delays && stageStyles.enterRow
            )}
            style={{ paddingLeft: line.indent * 12, ...delay(delays?.[index]) }}
          >
            <span className="rounded px-1">
              <Code text={line.text} />
            </span>
            {line.order !== undefined && orderAt !== undefined && (
              <span
                className={styles.order}
                style={delay(orderAt + (line.order - 1) * ORDER_STAGGER_MS)}
              >
                {line.order}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function JsxScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = openingStart(scene, previous)
  const dimmed = (zone: ZoneId) =>
    stageDimState(scene.focus, previous?.focus, previous !== undefined, zone)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {(Object.keys(ROUTES) as PacketKind[]).map((kind, index) => {
          const packet = plan.packets.find((item) => item.kind === kind)
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={PACKET_COLORS[kind]}
              active={packet !== undefined}
              activeAt={packet?.start}
              appearAt={
                opening === undefined
                  ? undefined
                  : opening + (index + 1) * OPENING_STAGGER_MS + CONNECTOR_SETTLE_MS
              }
            />
          )
        })}
      </ConnectorLayer>

      <StageZone
        box={ZONES.jsx}
        label="JSX"
        dimmed={dimmed("jsx")}
        enterAt={opening}
      >
        <div className="px-4 pt-4">
          <PaneTitle>what you write</PaneTitle>
          <CodeLines lines={JSX_LINES} />
        </div>
      </StageZone>

      <StageZone
        box={ZONES.compiled}
        label="Compiled call"
        dimmed={dimmed("compiled")}
        enterAt={opening === undefined ? undefined : opening + OPENING_STAGGER_MS}
      >
        {scene.compiled.shown ? (
          <div className="px-4 pt-4">
            <PaneTitle>what the compiler outputs</PaneTitle>
            <CodeLines
              lines={COMPILED_LINES}
              enterAt={scene.compiled.enters ? plan.zoneAt.compiled : undefined}
              orderAt={scene.compiled.order ? plan.orderAt : undefined}
            />
          </div>
        ) : (
          <Placeholder title="not compiled yet" detail="JSX still needs a compiler" />
        )}
      </StageZone>

      <StageZone
        box={ZONES.object}
        label="Element object"
        dimmed={dimmed("object")}
        enterAt={opening === undefined ? undefined : opening + 2 * OPENING_STAGGER_MS}
      >
        <ObjectPane scene={scene} previous={previous} at={plan.zoneAt.object} />
      </StageZone>

      {plan.packets.map((packet, index) => (
        <Packet
          key={`${packet.kind}-${index}`}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={PACKET_COLORS[packet.kind]}
          label={PACKET_LABELS[packet.kind]}
        />
      ))}

      {scene.recap &&
        plan.packets.map((packet) => (
          <Caption key={packet.kind} kind={packet.kind} at={packet.start} />
        ))}
    </StageWorld>
  )
}

/** On the opening Step, the Zones pop in one after another. */
function openingStart(scene: Scene, previous: Scene | undefined) {
  return previous === undefined ? planScene(scene).zoneAt.jsx : undefined
}

function Placeholder({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="grid h-full place-items-center p-5">
      <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 text-center font-mono text-[14px] text-muted-foreground">
        <span>
          {title}
          <br />
          <span className="text-[12px] opacity-70">{detail}</span>
        </span>
      </div>
    </div>
  )
}

function ObjectPane({
  scene,
  previous,
  at,
}: {
  scene: Scene
  previous?: Scene
  at?: number
}) {
  const { mode } = scene.object
  if (mode === "empty") {
    return <Placeholder title="no element yet" detail="the calls haven't run" />
  }
  // A pane that changes shape without a Packet still builds itself in.
  const reshaped = previous !== undefined && previous.object.mode !== mode
  const enterAt = scene.object.enters ? at : reshaped ? 0 : undefined
  const lines = OBJECT_LINES[mode]
  return (
    <div className="flex h-full flex-col px-4 pt-4">
      <PaneTitle>{mode === "json" ? "a forged element" : "what React receives"}</PaneTitle>
      <CodeLines lines={lines} enterAt={enterAt} />
      {mode === "json" && (
        <p
          className={cn(
            "mt-4 flex items-start gap-2 rounded-lg border border-destructive/60 bg-destructive/10 px-3 py-2 font-mono text-[12px] leading-snug text-destructive",
            enterAt !== undefined && stageStyles.enter
          )}
          style={delay(
            enterAt === undefined ? undefined : enterAt + lines.length * LINE_STAGGER_MS + 200
          )}
        >
          <BanIcon className="mt-0.5 size-3.5 shrink-0" />
          Objects are not valid as a React child
        </p>
      )}
    </div>
  )
}

const CAPTIONS: Record<PacketKind, ReactNode> = {
  compile: (
    <>
      <b>build time</b> · once
    </>
  ),
  call: (
    <>
      <b>render time</b> · every render
    </>
  ),
}

function Caption({ kind, at }: { kind: PacketKind; at: number }) {
  return (
    <div
      className={styles.caption}
      style={
        {
          left: CAPTION_SPOTS[kind].x,
          top: CAPTION_SPOTS[kind].y,
          "--packet-color": PACKET_COLORS[kind],
          animationDelay: `${at}ms`,
        } as CSSProperties
      }
    >
      {CAPTIONS[kind]}
    </div>
  )
}

export function JsxLegend() {
  return (
    <PacketLegend
      items={(Object.keys(PACKET_LABELS) as PacketKind[]).map((kind) => ({
        label: PACKET_LABELS[kind],
        color: PACKET_COLORS[kind],
      }))}
    />
  )
}
