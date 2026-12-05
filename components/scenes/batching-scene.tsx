import { HeartIcon } from "lucide-react"

import {
  PROCESS_STAGGER_MS,
  PRODUCT,
  ROUTES,
  WORLD,
  ZONES,
  planScene,
  queueResults,
  type BatchScene as Scene,
  type HandlerForm,
  type PacketKind,
  type ZoneId,
} from "@/lib/lessons/setstate-and-batching/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { cn } from "@/lib/utils"

import {
  Click,
  Connector,
  ConnectorLayer,
  PACKET_COLORS,
  Packet,
  PacketLegend,
  PaneTitle,
  StageWorld,
  Swap,
  Zone,
  delay,
  dimState,
  stageStyles,
} from "./stage/stage"
import styles from "./batching-scene.module.css"

const COLOR: Record<PacketKind, string> = {
  set1: PACKET_COLORS.setState,
  set2: PACKET_COLORS.setState,
  render: PACKET_COLORS.render,
  commit: PACKET_COLORS.commit,
}

const LABEL: Record<PacketKind, string> = {
  set1: "setLikes",
  set2: "setLikes",
  render: "render",
  commit: "commit",
}

const ZONE_ORDER: ZoneId[] = ["handler", "queue", "component", "dom"]

const ZONE_LABELS: Record<ZoneId, string> = {
  handler: "Event handler",
  queue: "Update queue",
  component: "Component",
  dom: "Real DOM",
}

type Plan = ReturnType<typeof planScene>

export function BatchingScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined ? plan.zoneAt.handler : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)
  // The two setLikes Packets share one Connector.
  const connectors: PacketKind[] = ["set1", "render", "commit"]

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {connectors.map((kind, index) => {
          const packet = plan.packets.find(
            (item) => item.kind === kind || (kind === "set1" && item.kind === "set2")
          )
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={COLOR[kind]}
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

      {ZONE_ORDER.map((zone, index) => (
        <Zone
          key={zone}
          box={ZONES[zone]}
          label={ZONE_LABELS[zone]}
          dimmed={dimmed(zone)}
          enterAt={opening === undefined ? undefined : opening + index * OPENING_STAGGER_MS}
        >
          {zone === "handler" && <HandlerPane scene={scene} previous={previous} plan={plan} />}
          {zone === "queue" && <QueuePane scene={scene} previous={previous} plan={plan} />}
          {zone === "component" && <ComponentPane scene={scene} previous={previous} plan={plan} />}
          {zone === "dom" && <DomPane scene={scene} previous={previous} plan={plan} />}
        </Zone>
      ))}

      {plan.packets.map((packet, index) => (
        <Packet
          key={`${packet.kind}-${index}`}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={COLOR[packet.kind]}
          label={LABEL[packet.kind]}
        />
      ))}
    </StageWorld>
  )
}

type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

/** The handler's lines; `call` marks which setLikes call a line is. */
const HANDLER_LINES: Record<HandlerForm, { text: string; indent: number; call?: number }[]> = {
  value: [
    { text: "function handleLike() {", indent: 0 },
    { text: "setLikes(likes + 1);", indent: 1, call: 0 },
    { text: "setLikes(likes + 1);", indent: 1, call: 1 },
    { text: "}", indent: 0 },
  ],
  updater: [
    { text: "function handleLike() {", indent: 0 },
    { text: "setLikes((l) => l + 1);", indent: 1, call: 0 },
    { text: "setLikes((l) => l + 1);", indent: 1, call: 1 },
    { text: "}", indent: 0 },
  ],
  timeout: [
    { text: "function handleLike() {", indent: 0 },
    { text: "setTimeout(() => {", indent: 1 },
    { text: "setLikes((l) => l + 1);", indent: 2, call: 0 },
    { text: "setLikes((l) => l + 1);", indent: 2, call: 1 },
    { text: "}, 500);", indent: 1 },
    { text: "}", indent: 0 },
  ],
}

function HandlerPane({ scene, previous, plan }: PaneProps) {
  const { form } = scene.handler
  const changed = previous !== undefined && previous.handler.form !== form
  const sets = plan.packets.filter((packet) => packet.kind === "set1" || packet.kind === "set2")
  return (
    <div className="flex h-full flex-col px-4 pt-4">
      <PaneTitle>{form === "timeout" ? "runs later, in a timeout" : "runs on click"}</PaneTitle>
      <div key={form} className="flex flex-col gap-1 font-mono text-[12.5px] text-heading">
        {HANDLER_LINES[form].map((line, index) => {
          const call = line.call === undefined ? undefined : sets[line.call]
          return (
            <div
              key={index}
              className={cn(changed && stageStyles.enterRow)}
              style={changed ? delay(index * 60) : undefined}
            >
              <span
                className={cn("inline-block rounded px-1.5 py-0.5", call && styles.callLit)}
                style={{ marginLeft: line.indent * 14, ...delay(call?.start) }}
              >
                {line.text}
              </span>
            </div>
          )
        })}
      </div>
      <p className="mt-auto mb-4 font-mono text-[12px] leading-snug text-muted-foreground">
        likes in this handler: <span className="text-heading">{scene.queue.base}</span>
      </p>
    </div>
  )
}

function QueuePane({ scene, previous, plan }: PaneProps) {
  const { status, base, mark } = scene.queue
  const { form } = scene.handler
  if (status === "empty") {
    return (
      <div className="grid h-full place-items-center p-4">
        <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 text-center font-mono text-[13px] text-muted-foreground">
          <span>
            empty
            <br />
            <span className="text-[12px] opacity-70">no updates waiting</span>
          </span>
        </div>
      </div>
    )
  }
  const results = queueResults(form, base)
  const updater = form !== "value"
  // A fresh click empties the old queue and fills a new one.
  const fresh = plan.queuedAt.length > 0
  const processed = status === "processed"
  const resultAt = (index: number) =>
    plan.processAt === undefined ? undefined : plan.processAt + index * PROCESS_STAGGER_MS
  const wasProcessed =
    !fresh && previous?.queue.status === "processed" && plan.processAt === undefined
  return (
    <div className="flex h-full flex-col px-4 pt-4">
      <PaneTitle>{processed ? "worked through in order" : "waiting for the render"}</PaneTitle>
      <p
        key={`base-${base}`}
        className={cn("mb-3 font-mono text-[12.5px] text-muted-foreground", fresh && stageStyles.fadeIn)}
        style={fresh ? delay(plan.queuedAt[0]) : undefined}
      >
        starts at <span className="text-heading">likes = {base}</span>
      </p>
      <ol className="flex flex-col gap-2.5">
        {results.map((result, index) => {
          const at = resultAt(index)
          return (
            <li
              key={`${base}-${form}-${index}`}
              className={cn(styles.update, fresh && stageStyles.enterRow)}
              style={fresh ? delay(plan.queuedAt[index]) : undefined}
            >
              <span className={styles.updateText}>
                {updater ? "(l) => l + 1" : `set likes to ${base + 1}`}
              </span>
              {processed && (
                <span
                  className={cn(styles.result, at !== undefined && styles.pop)}
                  style={delay(at)}
                >
                  → {result}
                </span>
              )}
              {mark && !updater && (
                <span
                  className={cn(styles.snapshot, styles.pop)}
                  style={delay(plan.markAt === undefined ? undefined : plan.markAt + index * 150)}
                >
                  read likes = {base}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {processed && (
        <p
          className={cn(
            "mt-auto mb-4 w-fit rounded-md border border-positive/50 px-2 py-1 font-mono text-[12.5px] text-heading",
            !wasProcessed && plan.processAt !== undefined && styles.pop
          )}
          style={delay(resultAt(2))}
        >
          new likes: {results[1]}
        </p>
      )}
    </div>
  )
}

function ComponentPane({ scene, previous, plan }: PaneProps) {
  const at = plan.zoneAt.component
  const before = previous?.component
  const likesChanged = at !== undefined && before !== undefined && before.likes !== scene.component.likes
  const rendersChanged =
    at !== undefined && before !== undefined && before.renders !== scene.component.renders
  return (
    <div className="flex h-full flex-col gap-4 px-4 pt-4">
      <PaneTitle>ProductRow · {PRODUCT}</PaneTitle>
      <dl className="flex flex-col gap-4">
        <div>
          <dt className="mb-1.5 text-[11px] tracking-widest text-muted-foreground uppercase">
            state · likes
          </dt>
          <dd
            className={cn(
              "w-fit rounded-md px-1 font-heading text-[28px] leading-none font-semibold text-heading",
              likesChanged && stageStyles.flash
            )}
            style={likesChanged ? delay(at) : undefined}
          >
            {likesChanged && before ? (
              <Swap from={before.likes} to={scene.component.likes} at={at} />
            ) : (
              scene.component.likes
            )}
          </dd>
        </div>
        <div>
          <dt className="mb-1.5 text-[11px] tracking-widest text-muted-foreground uppercase">
            times rendered
          </dt>
          <dd className="px-1 font-heading text-[28px] leading-none font-semibold text-heading">
            {rendersChanged && before ? (
              <Swap from={before.renders} to={scene.component.renders} at={at} />
            ) : (
              scene.component.renders
            )}
          </dd>
        </div>
      </dl>
    </div>
  )
}

function DomPane({ scene, previous, plan }: PaneProps) {
  const at = plan.zoneAt.dom
  const before = previous?.dom.likes
  const patched = at !== undefined && before !== undefined && before !== scene.dom.likes
  return (
    <div className="flex h-full flex-col px-4 pt-4">
      <PaneTitle>the page</PaneTitle>
      <div className={cn(stageStyles.box, "gap-2")}>
        <span className="px-1 text-primary">&lt;li&gt;</span>
        <div className="flex items-center gap-2 px-1">
          <span className="font-mono text-[14px] text-heading">{PRODUCT}</span>
          <span className="relative ml-auto">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-md border border-line/25 bg-surface-2 px-2 py-1 font-mono text-[13.5px] text-heading",
                patched && stageStyles.flash
              )}
              style={patched ? delay(at) : undefined}
            >
              <HeartIcon className="size-3 fill-fuchsia text-fuchsia" />
              {patched ? <Swap from={before} to={scene.dom.likes} at={at} /> : scene.dom.likes}
            </span>
            {plan.clickAt !== undefined && <Click at={plan.clickAt} />}
          </span>
        </div>
      </div>
    </div>
  )
}

export function BatchingLegend() {
  return (
    <PacketLegend
      items={[
        { label: "setState", color: PACKET_COLORS.setState },
        { label: "render", color: PACKET_COLORS.render },
        { label: "commit", color: PACKET_COLORS.commit },
      ]}
    />
  )
}
