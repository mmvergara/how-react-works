import type { ReactNode } from "react"

import {
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type PacketKind,
  type RefsScene as Scene,
  type ZoneId,
} from "@/lib/lessons/refs/scene"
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
import styles from "./refs-scene.module.css"

type Plan = ReturnType<typeof planScene>
type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

const KINDS: PacketKind[] = ["render", "commit", "attach"]

/** `attach` is commit work, so it shares the commit colour. */
const PACKET_COLOR: Record<PacketKind, string> = {
  render: PACKET_COLORS.render,
  commit: PACKET_COLORS.commit,
  attach: PACKET_COLORS.commit,
}

export function RefsScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.enters ? plan.zoneAt : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {KINDS.map((kind) => {
          const packet = plan.packets.find((sent) => sent.kind === kind)
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={PACKET_COLOR[kind]}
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
        box={ZONES.component}
        label="Component call"
        dimmed={dimmed("component")}
        enterAt={opening?.component}
      >
        <ComponentPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone
        box={ZONES.memory}
        label="React's memory"
        dimmed={dimmed("memory")}
        enterAt={opening?.memory}
      >
        <MemoryPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone box={ZONES.dom} label="Real DOM" dimmed={dimmed("dom")} enterAt={opening?.dom}>
        <DomPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      {plan.packets.map((packet) => (
        <Packet
          key={packet.kind}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={PACKET_COLOR[packet.kind]}
          label={packet.kind}
        />
      ))}
    </StageWorld>
  )
}

/** The Entrance for the `order`th node of a group that starts building at `at`. */
function entrance(at: number | undefined, order: number) {
  return {
    className: at === undefined ? undefined : stageStyles.enterRow,
    style: delay(at === undefined ? undefined : at + order * ROW_STAGGER_MS),
  }
}

function Pop({
  at,
  order = 0,
  className,
  children,
}: {
  at?: number
  order?: number
  className?: string
  children: ReactNode
}) {
  const motion = entrance(at, order)
  return (
    <div className={cn(className, motion.className)} style={motion.style}>
      {children}
    </div>
  )
}

/** A value that flashes and swaps at `at` if it changes during this Step. */
function Changing({ value, from, at }: { value: string; from?: string; at: number }) {
  const changes = from !== undefined && from !== value
  return (
    <span
      className={cn("rounded px-1 font-semibold", changes && stageStyles.flash)}
      style={delay(changes ? at : undefined)}
    >
      {changes ? <Swap from={from} to={value} at={at} /> : value}
    </span>
  )
}

function ComponentPane({ scene, previous, plan }: PaneProps) {
  const { title, rows } = scene.component
  const isNew = previous?.component.title !== title
  const at =
    previous === undefined
      ? plan.zoneAt.component
      : isNew
        ? plan.componentAt
        : undefined

  // A new title means a new call, so the rows build in again.
  return (
    <div key={title} className="flex h-full flex-col gap-2 px-4 pt-4">
      <Pop at={at}>
        <PaneTitle tone={previous && isNew ? "new" : "default"}>{title}</PaneTitle>
      </Pop>
      {rows.map((row, index) => (
        <Pop
          key={`${row.text}-${row.note ?? ""}`}
          at={at}
          order={index + 1}
          className={cn(
            stageStyles.box,
            "gap-1 px-3 py-2",
            row.tone === "bad" && "border-warning",
            row.tone === "muted" && "border-dashed text-muted-foreground"
          )}
        >
          <span>{row.text}</span>
          {row.note && (
            <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>→</span>
              <span className={cn(row.tone === "bad" && "text-warning")}>{row.note}</span>
            </span>
          )}
        </Pop>
      ))}
    </div>
  )
}

function MemoryPane({ scene, previous, plan }: PaneProps) {
  const { title, slots } = scene.memory
  const isNew = previous?.memory.title !== title
  const at =
    previous === undefined ? plan.zoneAt.memory : isNew ? plan.memoryAt : undefined

  return (
    <div key={title} className="flex h-full flex-col gap-2 px-4 pt-4">
      <Pop at={at}>
        <PaneTitle tone={previous && isNew ? "new" : "default"}>{title}</PaneTitle>
      </Pop>
      {slots.map((slot, index) => (
        <Pop
          key={slot.name}
          at={at}
          order={index + 1}
          className={styles.slot}
        >
          <span className="text-muted-foreground">{index + 1}</span>
          <span className="flex flex-col leading-tight">
            <span>{slot.name}</span>
            {slot.note && (
              <span className="text-[10px] text-muted-foreground">{slot.note}</span>
            )}
          </span>
          <span className="ml-auto text-heading">
            <Changing value={slot.value} from={slot.from} at={plan.memoryAt} />
          </span>
        </Pop>
      ))}
    </div>
  )
}

function DomPane({ scene, previous, plan }: PaneProps) {
  const { focused, attach } = scene.dom
  const opening = previous === undefined ? plan.zoneAt.dom : undefined
  const first = entrance(opening, 0)
  const second = entrance(opening, 1)
  const focusedBefore = previous?.dom.focused === true
  const turnedOn = Boolean(focused) && previous !== undefined && !focusedBefore
  const flashing = attach && previous !== undefined
  const box =
    "relative flex min-h-12 flex-col items-center justify-center rounded-lg border border-line bg-surface-1 px-2 py-1"

  return (
    <div className="flex h-full flex-col gap-3 px-3 pt-4 text-center font-mono text-[13px]">
      <div
        className={cn(
          box,
          first.className,
          focused && "border-primary",
          turnedOn && stageStyles.changedNew,
          flashing && styles.attached
        )}
        style={
          turnedOn || flashing
            ? { ...first.style, ...delay(plan.domAt) }
            : first.style
        }
      >
        <span className="text-[10px] text-muted-foreground">input</span>
        <span className="text-heading">Search</span>
        {focused && (
          <span
            className={cn(
              "rounded bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary",
              turnedOn && stageStyles.enterRow
            )}
            style={delay(turnedOn ? plan.domAt : undefined)}
          >
            focused
          </span>
        )}
      </div>
      <div className={cn("relative", second.className)} style={second.style}>
        <div className={box}>Focus</div>
        {scene.click && <Click at={plan.clickAt!} />}
      </div>
    </div>
  )
}

export function RefsLegend() {
  return (
    <PacketLegend
      items={[
        { label: "render", color: PACKET_COLORS.render },
        { label: "commit", color: PACKET_COLORS.commit },
        { label: "attach", color: PACKET_COLORS.commit },
      ]}
    />
  )
}
