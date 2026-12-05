import {
  LINE_STAGGER_MS,
  ROUTES,
  WORLD,
  ZONES,
  planScene,
  type HeapObject,
  type ImmutableScene as Scene,
  type PacketKind,
  type ZoneId,
} from "@/lib/lessons/immutable-updates/scene"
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
import styles from "./immutable-scene.module.css"

type Plan = ReturnType<typeof planScene>

const KINDS: PacketKind[] = ["setState", "render", "commit"]

export function ImmutableScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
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
        box={ZONES.objects}
        label="Objects in memory"
        dimmed={dimmed("objects")}
        enterAt={opening?.objects}
      >
        <ObjectsPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone
        box={ZONES.compare}
        label="React compares"
        dimmed={dimmed("compare")}
        enterAt={opening?.compare}
      >
        <ComparePane scene={scene} previous={previous} plan={plan} />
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

/** Whether the Step starts from a new run of the page, so its Zones rebuild. */
function startsOver(scene: Scene, previous?: Scene) {
  return previous === undefined || previous.page !== scene.page
}

function ObjectsPane({ scene, previous, plan }: PaneProps) {
  // What is already on the Stage when the Step's handler runs.
  const earlier = startsOver(scene, previous) ? scene.start?.objects : previous?.objects
  const column = (nested: boolean) => {
    const inColumn = (objects: HeapObject[] = []) =>
      objects.filter((object) => Boolean(object.nested) === nested)
    const before = inColumn(earlier)
    return (
      <div className="flex flex-col gap-4">
        {inColumn(scene.objects).map((object, slot) => {
          const was = before.findIndex((other) => other.id === object.id)
          // A card that changes place rebuilds there instead of jumping.
          const moved = was !== -1 && was !== slot
          return (
            <ObjectCard
              key={`${scene.page}-${object.id}-${slot}`}
              object={object}
              before={moved ? undefined : before[was]}
              moved={moved}
              scene={scene}
              previous={previous}
              plan={plan}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div className="grid h-full grid-cols-2 items-start gap-8 px-5 pt-5">
      {column(false)}
      {column(true)}
    </div>
  )
}

function ObjectCard({
  object,
  before,
  moved,
  scene,
  previous,
  plan,
}: PaneProps & { object: HeapObject; before?: HeapObject; moved: boolean }) {
  const fresh = startsOver(scene, previous)
  const zoneStart = plan.zoneAt.objects ?? 0
  // Cards held before the click build in with the Step; the handler's follow it.
  const at = scene.enters
    ? previous === undefined
      ? plan.stateAt
      : undefined
    : moved || (fresh && before)
      ? zoneStart
      : before
        ? undefined
        : plan.writeAt
  const line = (order: number) =>
    entrance(at === undefined ? undefined : at + order * LINE_STAGGER_MS)
  const kept = scene.state === object.id
  const current = scene.compared?.current
  // The object that was state until this Step's render.
  const replaced = !kept && current === object.id
  const keptAt =
    at !== undefined || (current !== undefined && current !== scene.state)
      ? plan.stateAt
      : undefined
  const marker = entrance(kept ? keptAt : undefined)
  const card = line(0)

  return (
    <div
      className={cn(stageStyles.box, "gap-2 px-3 py-3", card.className)}
      style={card.style}
    >
      <div className="flex h-5 items-center justify-between">
        <PaneTitle tone={at !== undefined ? "new" : "default"}>
          {scene.topic === "tags" ? "array" : "object"} {object.id}
        </PaneTitle>
        {(kept || replaced) && (
          <span
            className={cn(
              "text-[11px] font-bold text-fuchsia uppercase",
              replaced ? styles.leaving : marker.className
            )}
            style={replaced ? delay(plan.stateAt) : marker.style}
          >
            state
          </span>
        )}
      </div>
      {(kept || replaced) && (
        <span
          aria-hidden="true"
          className={cn(
            styles.ring,
            replaced ? styles.leaving : keptAt !== undefined && stageStyles.fadeIn
          )}
          style={delay(replaced ? plan.stateAt : keptAt)}
        />
      )}
      {object.fields.map((field, index) => {
        const old = before?.fields.find((other) => other.name === field.name)
        // A field the handler wrote into an object that already existed.
        const added = before !== undefined && old === undefined
        const changed = old !== undefined && old.value !== field.value
        const motion = added ? entrance(plan.writeAt) : line(index + 1)
        // A changed field arrives with its card, then flashes as it is written.
        return (
          <span key={field.name} className={motion.className} style={motion.style}>
            <span
              className={cn(stageStyles.chip, "w-full justify-between", changed && stageStyles.flash)}
              style={delay(changed ? plan.writeAt : undefined)}
            >
              <span className="text-muted-foreground">{field.name}</span>
              <span className={cn("font-semibold", field.pointsTo && "text-primary")}>
                {changed ? (
                  <Swap from={old.value} to={field.value} at={plan.writeAt} />
                ) : (
                  field.value
                )}
              </span>
            </span>
          </span>
        )
      })}
    </div>
  )
}

function ComparePane({ scene, previous, plan }: PaneProps) {
  const { compared } = scene
  if (!compared) {
    const idle = entrance(
      previous === undefined || previous.compared ? (plan.zoneAt.compare ?? 0) : undefined
    )
    return (
      <div className="grid h-full place-items-center px-3">
        <p
          key={scene.recap ? "recap" : "idle"}
          className={cn("text-center font-mono text-[12px] text-muted-foreground", idle.className)}
          style={idle.style}
        >
          {scene.recap ? "new object → render" : "no update yet"}
        </p>
      </div>
    )
  }

  const same = Object.is(compared.current, compared.next)
  const call = entrance(plan.compareAt)
  const result = entrance(plan.compareAt + LINE_STAGGER_MS)
  const verdict = entrance(plan.compareAt + 2 * LINE_STAGGER_MS)

  return (
    <div
      key={scene.handler}
      className="flex h-full flex-col items-center justify-center gap-3 px-3 font-mono"
    >
      <span className={cn(stageStyles.chip, call.className)} style={call.style}>
        Object.is({compared.current}, {compared.next})
      </span>
      <span
        className={cn(
          "text-[24px] font-bold",
          same ? "text-warning" : "text-positive",
          result.className
        )}
        style={result.style}
      >
        {String(same)}
      </span>
      <span
        className={cn("text-center text-[12px] text-muted-foreground", verdict.className)}
        style={verdict.style}
      >
        {same ? "identical: update ignored" : "different: render"}
      </span>
    </div>
  )
}

function BrowserPane({ scene, previous, plan }: PaneProps) {
  const fresh = startsOver(scene, previous)
  const pageAt = fresh ? (scene.enters ? plan.domAt : (plan.zoneAt.dom ?? 0)) : undefined
  const page = entrance(pageAt)
  const button = entrance(
    fresh || previous?.handler !== scene.handler ? (pageAt ?? 0) : undefined
  )

  return (
    <div className="flex h-full flex-col gap-4 px-3 pt-5">
      <div
        key={scene.page}
        className={cn(
          "flex flex-col gap-3 rounded-lg border border-line bg-surface-1 px-2 py-4 font-mono text-[13px]",
          page.className
        )}
        style={page.style}
      >
        {scene.dom.map(([label, value]) => {
          const shown = fresh ? scene.start?.dom : previous?.dom
          const from = shown?.find(([other]) => other === label)?.[1]
          const changed = from !== undefined && from !== value
          return (
            <div key={label} className="flex flex-col items-center gap-1">
              <span className="text-[11px] text-muted-foreground">{label}</span>
              <span
                className={cn(
                  "rounded px-1 text-[15px] font-bold text-heading",
                  changed && stageStyles.flash
                )}
                style={delay(changed ? plan.domAt : undefined)}
              >
                {changed ? <Swap from={from} to={value} at={plan.domAt} /> : value}
              </span>
            </div>
          )
        })}
      </div>
      {scene.handler && (
        <span
          key={scene.handler}
          className={cn("relative self-center", button.className)}
          style={button.style}
        >
          <span className={cn(stageStyles.chip, "h-8")}>{scene.handler}</span>
          {plan.clickAt !== undefined && <Click at={plan.clickAt} />}
        </span>
      )}
    </div>
  )
}

export function ImmutableLegend() {
  return (
    <PacketLegend
      items={KINDS.map((kind) => ({ label: kind, color: PACKET_COLORS[kind] }))}
    />
  )
}
