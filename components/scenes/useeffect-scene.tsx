import type { ReactNode } from "react"

import {
  LOG_STAGGER_MS,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type LogEntry,
  type PacketKind,
  type UseEffectScene as Scene,
  type ZoneId,
} from "@/lib/lessons/useeffect-timing/scene"
import { CONNECTOR_SETTLE_MS } from "@/lib/stage/timeline"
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
  Zone,
  delay,
  dimState,
  stageStyles,
} from "./stage/stage"
import styles from "./useeffect-scene.module.css"

type Plan = ReturnType<typeof planScene>
type PaneProps = { scene: Scene; previous?: Scene; plan: Plan }

const KINDS: PacketKind[] = ["commit", "paint", "effect"]

/** Committing is green, painting is rendering's blue, and the Effect steps outside React in amber. */
const PACKET_COLOR: Record<PacketKind, string> = {
  commit: PACKET_COLORS.commit,
  paint: PACKET_COLORS.render,
  effect: "var(--warning)",
}

export function UseEffectScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined && scene.enters ? plan.zoneAt : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {KINDS.map((kind) => {
          const packet = plan.packets.find((sent) => sent.kind === kind)
          // On the opening Step, a line fades in once both Zones it joins have landed.
          const landing =
            kind === "commit"
              ? opening?.dom
              : kind === "paint"
                ? opening?.browser
                : opening?.effect
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={PACKET_COLOR[kind]}
              active={packet !== undefined}
              activeAt={packet?.start}
              appearAt={landing === undefined ? undefined : landing + CONNECTOR_SETTLE_MS}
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
        box={ZONES.dom}
        label="Commit · DOM"
        dimmed={dimmed("dom")}
        enterAt={opening?.dom}
      >
        <DomPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone
        box={ZONES.browser}
        label="Browser paint"
        dimmed={dimmed("browser")}
        enterAt={opening?.browser}
      >
        <BrowserPane scene={scene} previous={previous} plan={plan} />
      </Zone>

      <Zone
        box={ZONES.effect}
        label="Effect"
        dimmed={dimmed("effect")}
        enterAt={opening?.effect}
      >
        <EffectPane scene={scene} previous={previous} plan={plan} />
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

/** Swaps one word for another without reserving the wider of the two. */
function WordSwap({ from, to, at }: { from: string; to: string; at: number }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="invisible">{to}</span>
      <span
        className={cn("absolute inset-0", stageStyles.swapOut)}
        style={delay(at)}
      >
        {from}
      </span>
      <span
        className={cn("absolute inset-0", stageStyles.swapIn)}
        style={delay(at + 120)}
      >
        {to}
      </span>
    </span>
  )
}

function ComponentPane({ scene, previous, plan }: PaneProps) {
  const { title, rows } = scene.component
  const isNew = previous?.component.title !== title
  const at = isNew ? plan.renderAt : undefined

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
          <span className="text-[12.5px]">{row.text}</span>
          {row.note && (
            <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>→</span>
              <span>{row.note}</span>
            </span>
          )}
        </Pop>
      ))}
      <p className="mt-auto border-t border-line/25 pt-2 font-mono text-[10px] text-muted-foreground">
        pure call → new elements
      </p>
    </div>
  )
}

function DomPane({ scene, previous, plan }: PaneProps) {
  const { roomId, nickname } = scene.dom
  const roomChanged = previous !== undefined && previous.dom.roomId !== roomId
  const nicknameChanged = previous !== undefined && previous.dom.nickname !== nickname
  const at = plan.commitAt

  return (
    <div className="flex h-full flex-col gap-2 px-3 pt-4 font-mono text-[11px]">
      <PaneTitle>DOM nodes</PaneTitle>
      <div className="flex flex-col gap-1.5 rounded-lg border border-line/60 bg-surface-2 p-2">
        <Node tag="div" detail="the page" />
        <Node tag="button" detail="Switch room" indent />
        <Node
          tag="input"
          detail={
            nicknameChanged ? (
              <WordSwap
                from={`"${previous.dom.nickname}"`}
                to={`"${nickname}"`}
                at={at}
              />
            ) : (
              `"${nickname}"`
            )
          }
          indent
        />
        <Node
          tag="h1"
          detail={
            <span>
              Welcome to the{" "}
              {roomChanged ? (
                <WordSwap from={previous.dom.roomId} to={roomId} at={at} />
              ) : (
                roomId
              )}{" "}
              room!
            </span>
          }
          indent
        />
      </div>
      <p className="mt-auto border-t border-line/25 pt-2 font-mono text-[10px] text-muted-foreground">
        written by React during commit
      </p>
    </div>
  )
}

function Node({
  tag,
  detail,
  indent,
}: {
  tag: string
  detail: ReactNode
  indent?: boolean
}) {
  return (
    <div className={cn("flex items-baseline gap-1.5", indent && "pl-3")}>
      <span className="shrink-0 text-primary">{`<${tag}>`}</span>
      <span className="min-w-0 leading-snug text-muted-foreground">{detail}</span>
    </div>
  )
}

function BrowserPane({ scene, previous, plan }: PaneProps) {
  const { roomId, nickname } = scene.browser
  const paint = plan.packets.some((packet) => packet.kind === "paint")
  const paintAt = plan.paintAt
  const roomChanged = previous !== undefined && previous.browser.roomId !== roomId
  const nicknameChanged = previous !== undefined && previous.browser.nickname !== nickname

  return (
    <div className={cn("flex h-full flex-col", styles.screen)}>
      <div className="flex items-center gap-2 border-b border-line/25 bg-surface-1 px-3 py-2">
        <span className="flex gap-1">
          <i className="size-1.5 rounded-full bg-destructive/80" />
          <i className="size-1.5 rounded-full bg-warning/80" />
          <i className="size-1.5 rounded-full bg-positive/80" />
        </span>
        <span className="flex flex-1 items-center rounded-md bg-surface-0 px-2 py-1 font-mono text-[10px] text-muted-foreground">
          chat.example
        </span>
      </div>

      <div className="relative flex flex-1 flex-col gap-2.5 p-3">
        <div className="relative w-fit">
          <span className="rounded-md border border-line bg-surface-1 px-2 py-1 font-mono text-[10.5px] text-heading">
            Switch room
          </span>
          {scene.click && plan.clickAt !== undefined && <Click at={plan.clickAt} />}
        </div>

        <div className="rounded-md border border-line bg-surface-0 px-2 py-1.5 font-mono text-[10.5px]">
          {nicknameChanged ? (
            <WordSwap
              from={previous.browser.nickname}
              to={nickname}
              at={paintAt}
            />
          ) : nickname ? (
            <span className="text-heading">{nickname}</span>
          ) : (
            <span className="text-muted-foreground">Nickname</span>
          )}
        </div>

        <p className="font-heading text-[15px] leading-tight font-semibold text-heading">
          Welcome to the{" "}
          {roomChanged ? (
            <WordSwap from={previous.browser.roomId} to={roomId} at={paintAt} />
          ) : (
            roomId
          )}{" "}
          room!
        </p>

        {paint && (
          <span
            className={styles.paint}
            style={delay(paintAt)}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex items-center gap-1.5 border-t border-line/25 bg-surface-1 px-3 py-1.5 font-mono text-[9.5px] text-muted-foreground">
        <span className="size-1.5 rounded-full bg-positive" />
        painted
      </div>
    </div>
  )
}

function EffectPane({ scene, previous, plan }: PaneProps) {
  const { deps, room, log = [], skipped, callout, order } = scene.effect
  const before = previous?.effect.log?.length ?? 0

  return (
    <div className="flex h-full flex-col px-4 pt-4">
      <div className="flex items-center gap-2">
        <PaneTitle>useEffect</PaneTitle>
        <code className="rounded bg-surface-1 px-1.5 py-0.5 font-mono text-[10.5px] text-heading">
          {deps}
        </code>
        {skipped && (
          <span className="ml-auto rounded-full border border-warning/60 bg-warning/10 px-2 py-0.5 font-mono text-[10px] text-warning">
            skipped
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center gap-2 rounded-lg border border-line bg-surface-1 px-2.5 py-2 font-mono text-[11.5px]">
        <span
          className={cn("size-2 rounded-full", room ? "bg-positive" : "bg-muted-foreground")}
        />
        {room ? (
          <span className="text-heading">connected · {room}</span>
        ) : (
          <span className="text-muted-foreground">not connected</span>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1.5">
        {log.map((entry, index) => {
          const isNew = index >= before
          const at = isNew ? plan.effectAt + (index - before) * LOG_STAGGER_MS : undefined
          return <LogRow key={`${entry.kind}-${entry.room}-${index}`} entry={entry} at={at} />
        })}
      </div>

      {callout && (
        <p className="mt-3 rounded-md border border-line/60 bg-surface-2 px-2 py-1.5 text-[11px] text-muted-foreground">
          {callout}
        </p>
      )}

      {order ? (
        <OrderStrip order={order} />
      ) : (
        <p className="mt-auto pt-3 font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
          outside React
        </p>
      )}
    </div>
  )
}

function LogRow({ entry, at }: { entry: LogEntry; at?: number }) {
  const connect = entry.kind === "connect"
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md border border-line bg-surface-1 px-2 py-1.5 font-mono text-[11px]",
        at !== undefined && stageStyles.enterRow
      )}
      style={delay(at)}
    >
      <span className={cn("size-1.5 rounded-full", connect ? "bg-positive" : "bg-warning")} />
      <span className="text-heading">
        {connect ? "connect" : "disconnect"}({entry.room})
      </span>
      <span className="ml-auto text-[9px] tracking-widest text-muted-foreground uppercase">
        {connect ? "setup" : "cleanup"}
      </span>
    </div>
  )
}

function OrderStrip({ order }: { order: "after-paint" | "before-paint" }) {
  const phases =
    order === "after-paint"
      ? ["commit", "paint", "effect"]
      : ["commit", "effect", "paint"]

  return (
    <div className="mt-auto pt-3">
      <p className="mb-1 font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
        order
      </p>
      <div className="flex items-center gap-1 font-mono text-[10px]">
        {phases.map((phase, index) => (
          <span key={phase} className="flex items-center gap-1">
            {index > 0 && <span className="text-muted-foreground">→</span>}
            <span
              className={cn(
                "rounded px-1.5 py-0.5",
                phase === "effect"
                  ? "bg-warning/15 text-warning"
                  : phase === "paint"
                    ? "bg-primary/15 text-primary"
                    : "bg-positive/15 text-positive"
              )}
            >
              {phase}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function UseEffectLegend() {
  return (
    <PacketLegend
      items={KINDS.map((kind) => ({
        label: kind,
        color: PACKET_COLOR[kind],
      }))}
    />
  )
}
