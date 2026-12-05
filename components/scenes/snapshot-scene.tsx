import {
  LINE_STAGGER_MS,
  ROUTES,
  WORLD,
  ZONES,
  handlerLines,
  planScene,
  type PacketKind,
  type Render,
  type SnapshotScene as Scene,
  type ZoneId,
} from "@/lib/lessons/state-as-a-snapshot/scene"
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
import styles from "./snapshot-scene.module.css"

type Plan = ReturnType<typeof planScene>

const KINDS: PacketKind[] = ["render", "setState", "commit"]

export function SnapshotScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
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
        box={ZONES.memory}
        label="React's memory"
        dimmed={dimmed("memory")}
        enterAt={opening?.memory}
      >
        <MemoryPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone
        box={ZONES.renders}
        label="Renders"
        dimmed={dimmed("renders")}
        enterAt={opening?.renders}
      >
        <RendersPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone box={ZONES.dom} label="Browser" dimmed={dimmed("dom")} enterAt={opening?.dom}>
        <BrowserPane scene={scene} previous={previous} plan={plan} />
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

/** The Entrance of a node that arrives at `at`; without it the node is settled. */
function entrance(at: number | undefined) {
  return {
    className: at === undefined ? undefined : stageStyles.enterRow,
    style: delay(at),
  }
}

type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

function MemoryPane({ scene, previous, plan }: PaneProps) {
  const { value, from, next } = scene.state
  const isNew = previous?.component !== scene.component
  const at = isNew ? (plan.zoneAt.memory ?? 0) : undefined
  const asked = next !== undefined && (isNew || previous?.state.next !== next)
  const title = entrance(at)
  const kept = entrance(at === undefined ? undefined : at + LINE_STAGGER_MS)
  const pending = entrance(asked ? plan.stateAt : undefined)

  return (
    <div key={scene.component} className="flex h-full flex-col gap-3 px-4 pt-4">
      <div {...title}>
        <PaneTitle>{scene.component}</PaneTitle>
      </div>
      <div
        className={cn(stageStyles.chip, "h-11 justify-between", kept.className)}
        style={kept.style}
      >
        <span className="text-muted-foreground">count</span>
        <span
          className={cn("rounded px-1 font-semibold", from !== undefined && stageStyles.flash)}
          style={delay(from === undefined ? undefined : plan.stateAt)}
        >
          {from === undefined ? value : <Swap from={from} to={value} at={plan.stateAt} />}
        </span>
      </div>
      {next !== undefined && (
        <div
          className={cn(
            "rounded-lg border border-dashed border-fuchsia px-2 py-2 text-center font-mono text-[12px] text-fuchsia",
            pending.className
          )}
          style={pending.style}
        >
          next render: {next}
        </div>
      )}
    </div>
  )
}

function RendersPane({ scene, previous, plan }: PaneProps) {
  return (
    <div className="grid h-full grid-cols-2 items-start gap-3 px-3 pt-4">
      {scene.renders.map((render, index) => (
        <RenderCard
          key={`${scene.component}-${render.number}`}
          render={render}
          scene={scene}
          previous={previous}
          plan={plan}
          replaced={index < scene.renders.length - 1}
        />
      ))}
    </div>
  )
}

function RenderCard({
  render,
  replaced,
  scene,
  previous,
  plan,
}: PaneProps & { render: Render; replaced: boolean }) {
  const before =
    previous?.component === scene.component
      ? previous.renders.find((other) => other.number === render.number)
      : undefined
  // Swapping the component rebuilds the cards at the start of the Step, so the
  // simulated click lands on a card that is already there.
  const componentChanged = previous !== undefined && previous.component !== scene.component
  const at = before ? undefined : componentChanged ? LEAD_MS : plan.rendersAt
  const line = (order: number) =>
    entrance(at === undefined ? undefined : at + order * LINE_STAGGER_MS)
  // Filling the values in rewrites lines of a card that is already there.
  const filledIn = before?.asWritten && !render.asWritten
  const delayed = scene.component === "DelayedCounter"
  const written = handlerLines(delayed)
  const lines = handlerLines(delayed, render.asWritten ? undefined : render.count)
  const newlyReplaced =
    replaced && previous !== undefined && previous.renders.at(-1)?.number === render.number
  const running = scene.running === render.number
  const card = line(0)

  return (
    <div
      className={cn(
        stageStyles.box,
        "gap-2 px-3 py-3",
        replaced && styles.older,
        running && styles.running,
        newlyReplaced ? styles.replaced : card.className
      )}
      style={newlyReplaced ? delay(plan.rendersAt) : card.style}
    >
      <div {...line(1)}>
        <PaneTitle tone={!replaced && at !== undefined ? "new" : "default"}>
          render #{render.number}
        </PaneTitle>
      </div>
      <div {...line(2)}>
        <span className={cn(stageStyles.chip, "font-semibold")}>count = {render.count}</span>
      </div>
      <div {...line(3)}>
        &lt;h1&gt;{render.count}&lt;/h1&gt;
      </div>
      <div className="mt-1 flex flex-col gap-1 border-t border-line/25 pt-2">
        <span className={cn("text-muted-foreground", line(4).className)} style={line(4).style}>
          handleClick
        </span>
        {lines.map((text, index) => {
          const motion = line(Math.min(5 + index, 7))
          return (
            <span
              key={index}
              className={cn("whitespace-pre", motion.className)}
              style={motion.style}
            >
              {filledIn && text !== written[index] ? (
                <Swap from={written[index]} to={text} at={plan.rendersAt + index * 120} />
              ) : (
                text
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function BrowserPane({ scene, previous, plan }: PaneProps) {
  const { count, from, alert, timer } = scene.dom
  const isNew = previous?.component !== scene.component
  // The page first appears when the first render is committed; a component
  // swap rebuilds it at the start of the Step, before the simulated click.
  const page = entrance(isNew ? (previous === undefined ? plan.domAt : LEAD_MS) : undefined)
  const alertIsNew = isNew || previous?.dom.alert !== alert
  const timerChanged = isNew || previous?.dom.timer !== timer
  const alertMotion = entrance(alertIsNew ? plan.alertAt : undefined)
  const timerMotion = entrance(timerChanged ? plan.timerAt : undefined)

  return (
    <div key={scene.component} className="flex h-full flex-col gap-4 px-3 pt-4">
      <div
        className={cn(
          "flex flex-col items-center gap-3 rounded-lg border border-line bg-surface-1 px-2 py-4 font-mono text-[13px]",
          page.className
        )}
        style={page.style}
      >
        <span
          className={cn(
            "grid h-16 w-full place-items-center rounded-md bg-surface-3 text-[24px] font-bold text-heading",
            from !== undefined && stageStyles.flash
          )}
          style={delay(from === undefined ? undefined : plan.domAt)}
        >
          {from === undefined ? count : <Swap from={from} to={count} at={plan.domAt} />}
        </span>
        <span className="relative">
          <span className={cn(stageStyles.chip, "h-8")}>+1</span>
          {plan.clickAt !== undefined && <Click at={plan.clickAt} />}
        </span>
      </div>

      {timer && (
        <div
          key={timer}
          className={cn(
            "rounded-lg border border-dashed border-line px-2 py-2 text-center font-mono text-[12px] text-muted-foreground",
            timerMotion.className
          )}
          style={timerMotion.style}
        >
          {timer === "waiting" ? "timer: 3 seconds…" : "timer fired"}
        </div>
      )}

      {alert !== undefined && (
        <div
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border-2 border-warning bg-surface-1 px-2 py-3 font-mono",
            alertMotion.className
          )}
          style={alertMotion.style}
        >
          <span className="text-[11px] tracking-widest text-muted-foreground uppercase">
            alert
          </span>
          <span className="text-[24px] font-bold text-warning">{alert}</span>
          <span className={cn(stageStyles.chip, "h-7")}>OK</span>
        </div>
      )}
    </div>
  )
}

export function SnapshotLegend() {
  return (
    <PacketLegend
      items={KINDS.map((kind) => ({ label: kind, color: PACKET_COLORS[kind] }))}
    />
  )
}
