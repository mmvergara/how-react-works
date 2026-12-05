import type { ReactNode } from "react"

import {
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type MemoryScene as Scene,
  type PacketKind,
  type Value,
  type ZoneId,
} from "@/lib/lessons/state-is-a-hooks-memory/scene"
import { CONNECTOR_SETTLE_MS, LEAD_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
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
import styles from "./memory-scene.module.css"

type Plan = ReturnType<typeof planScene>

const KINDS: PacketKind[] = ["setState", "render"]

export function MemoryScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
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
          color={PACKET_COLORS[packet.kind]}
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
function Changing({ value, from, at }: Value & { at: number }) {
  const changes = from !== undefined
  return (
    <span
      className={cn("rounded px-1 font-semibold", changes && stageStyles.flash)}
      style={delay(changes ? at : undefined)}
    >
      {changes ? <Swap from={from} to={value} at={at} /> : value}
    </span>
  )
}

type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

function ComponentPane({ scene, previous, plan }: PaneProps) {
  const { title, rows } = scene.component
  const isNew = previous?.component.title !== title
  // On the opening Step the rows arrive with their Zone, before the click.
  const at = !isNew ? undefined : (plan.zoneAt.component ?? plan.componentAt)

  // A new call remounts, so it builds in again.
  return (
    <div key={title} className="flex h-full flex-col gap-2 px-4 pt-4">
      <Pop at={at}>
        <PaneTitle tone={previous && isNew ? "new" : "default"}>{title}</PaneTitle>
      </Pop>
      {rows.map((row, index) => (
        <Pop
          key={row.code}
          at={at}
          order={index + 1}
          className={cn(
            stageStyles.box,
            "gap-1.5 px-3 py-2",
            row.tone === "bad" && "border-warning",
            row.tone === "muted" && "border-dashed text-muted-foreground"
          )}
        >
          <span>{row.code}</span>
          <span className="flex items-center gap-2">
            <span className="text-muted-foreground">→</span>
            <span className={cn(row.tone === "bad" && "text-warning")}>
              <Changing value={row.value} from={row.from} at={plan.componentAt} />
            </span>
          </span>
        </Pop>
      ))}
    </div>
  )
}

const COPY_NAMES = ["first Gallery", "second Gallery"]

function MemoryPane({ scene, previous, plan }: PaneProps) {
  if (!scene.memory.length) {
    const at = previous === undefined ? plan.zoneAt.memory : undefined
    return (
      <div className="grid h-full place-items-center p-5">
        <Pop
          at={at}
          className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 text-center font-mono text-[14px] text-muted-foreground"
        >
          nothing kept
        </Pop>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-5 px-4 pt-4">
      {scene.memory.map((list, copy) => {
        const names = list.map((slot) => slot.name).join()
        const known = previous?.memory[copy]?.map((slot) => slot.name).join() === names
        // A new list is part of the Zone rebuilding, so new lists build in together.
        const at = known ? undefined : LEAD_MS + copy * ROW_STAGGER_MS
        const title = scene.memory.length > 1 ? COPY_NAMES[copy] : "state, in call order"
        return (
          <div key={`${copy}-${names}`} className="flex flex-col gap-1.5">
            <Pop at={at}>
              <PaneTitle>{title}</PaneTitle>
            </Pop>
            {list.map((slot, index) => (
              <Pop
                key={slot.name}
                at={at}
                order={index + 1}
                className={cn(stageStyles.chip, "h-10 gap-3")}
              >
                <span
                  className={cn(styles.position, plan.markAt !== undefined && styles.walked)}
                  style={delay(
                    plan.markAt === undefined ? undefined : plan.markAt + index * ROW_STAGGER_MS * 2
                  )}
                >
                  {index + 1}
                </span>
                <span className="text-muted-foreground">{slot.name}</span>
                <span className="ml-auto text-heading">
                  <Changing value={slot.value} from={slot.from} at={plan.memoryAt} />
                </span>
              </Pop>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function DomPane({ scene, previous, plan }: PaneProps) {
  const { copies, error } = scene.dom
  const opening = previous === undefined ? plan.zoneAt.dom : undefined

  if (error) {
    return (
      <div className="px-3 pt-4">
        <Pop
          at={plan.domAt}
          className="rounded-lg border border-warning bg-surface-1 px-3 py-4 text-center font-mono text-[13px] text-warning"
        >
          {error}
        </Pop>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-5 px-3 pt-4">
      {copies.map((copy, index) => {
        const isNew = !previous || previous.dom.copies[index] === undefined
        return (
          <Pop
            key={index}
            at={isNew ? (opening ?? plan.domAt) : undefined}
            order={index}
            className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface-1 px-2 py-3 font-mono text-[13px]"
          >
            <span className="grid h-16 w-full place-items-center rounded-md bg-surface-3 text-heading">
              <Changing value={copy.value} from={copy.from} at={plan.domAt} />
            </span>
            <span className="relative">
              <span className={cn(stageStyles.chip, "h-8")}>Next</span>
              {plan.clickAt !== undefined && scene.click === index && (
                <Click at={plan.clickAt} />
              )}
            </span>
          </Pop>
        )
      })}
    </div>
  )
}

export function MemoryLegend() {
  return (
    <PacketLegend
      items={[
        { label: "setState", color: PACKET_COLORS.setState },
        { label: "render", color: PACKET_COLORS.render },
      ]}
    />
  )
}
