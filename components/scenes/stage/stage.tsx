import type { CSSProperties, ReactNode } from "react"

import type { Box } from "@/components/lesson/stage-viewport"
import type { PlannedPacket } from "@/lib/stage/timeline"
import { cn } from "@/lib/utils"

import styles from "./stage.module.css"

/**
 * Packet colours, shared by every Lesson so the same work always looks the
 * same: rendering is blue, committing green, state updates fuchsia.
 * Compiling is build-time work, so it is amber; comparing and calling are rendering.
 */
export const PACKET_COLORS = {
  render: "var(--primary)",
  commit: "var(--positive)",
  setState: "var(--fuchsia)",
  compare: "var(--primary)",
  compile: "var(--warning)",
  call: "var(--primary)",
} as const

export type PacketColorKey = keyof typeof PACKET_COLORS

export type { Box }

/** Height of a Zone's label, which sits above its card. */
export const ZONE_LABEL_H = 26

export function delay(ms: number | undefined): CSSProperties | undefined {
  return ms === undefined ? undefined : { animationDelay: `${ms}ms` }
}

/** A delay far enough in the past that an animation shows its end state at once. */
export const SETTLED = -10000

/** Whether a Zone is dimmed now, and whether it was in the previous Step, so focus can glide across. */
export type DimState = { now: boolean; before?: boolean }

export function dimState<Id extends string>(
  focus: Id | undefined,
  previousFocus: Id | undefined,
  hasPrevious: boolean,
  zone: Id
): DimState {
  return {
    now: Boolean(focus && focus !== zone),
    before: hasPrevious ? Boolean(previousFocus && previousFocus !== zone) : undefined,
  }
}

/** The fixed-size world every Stage draws into; the viewport scales it. */
export function StageWorld({
  world,
  children,
}: {
  world: { width: number; height: number }
  children: ReactNode
}) {
  return (
    <div className="relative" style={{ width: world.width, height: world.height }}>
      {children}
    </div>
  )
}

/** SVG layer for Connectors, under the Zones. */
export function ConnectorLayer({
  world,
  children,
}: {
  world: { width: number; height: number }
  children: ReactNode
}) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0"
      width={world.width}
      height={world.height}
    >
      {children}
    </svg>
  )
}

/** The dashed path between two Zones. It lights up in its Packet's colour while active. */
export function Connector({
  path,
  color,
  active,
  /** When the Packet using it leaves, so the light-up lands with it. */
  activeAt,
  /** When the Connector fades in, if it appears this Step. */
  appearAt,
  muted,
}: {
  path: string
  color: string
  active?: boolean
  activeAt?: number
  appearAt?: number
  muted?: boolean
}) {
  return (
    <g
      className={cn(appearAt !== undefined && styles.fadeIn)}
      style={delay(appearAt)}
    >
      <path
        d={path}
        className={cn(styles.connector, active && styles.connectorActive)}
        style={
          {
            "--packet-color": color,
            animationDelay: activeAt === undefined ? undefined : `0ms, ${activeAt}ms`,
            opacity: muted ? 0.5 : undefined,
          } as CSSProperties
        }
      />
    </g>
  )
}

/** A labelled Packet riding `path` for the planned time. */
export function Packet({
  packet,
  path,
  color,
  label,
}: {
  packet: PlannedPacket<string>
  path: string
  color: string
  label: string
}) {
  return (
    <div
      className={styles.packet}
      style={
        {
          offsetPath: `path("${path}")`,
          "--packet-color": color,
          "--travel-ms": `${packet.ms}ms`,
          animationDelay: `${packet.start}ms`,
        } as CSSProperties
      }
    >
      {label}
    </div>
  )
}

/** One region of the Stage: a label above a card, placed at `box` in world coordinates. */
export function Zone({
  box,
  label,
  dimmed,
  enterAt,
  children,
}: {
  box: Box
  label: string
  dimmed: DimState
  enterAt?: number
  children: ReactNode
}) {
  const refocus =
    enterAt === undefined &&
    dimmed.before !== undefined &&
    dimmed.before !== dimmed.now
  return (
    <section
      aria-label={label}
      data-dimmed={dimmed.now}
      className={cn(
        styles.zone,
        enterAt !== undefined && styles.enter,
        refocus && (dimmed.now ? styles.dimIn : styles.lightUp)
      )}
      style={{
        left: box.x,
        top: box.y - ZONE_LABEL_H,
        width: box.w,
        height: box.h + ZONE_LABEL_H,
        ...delay(enterAt),
      }}
    >
      <div className={styles.zoneLabel}>{label}</div>
      <div className={styles.card}>{children}</div>
    </section>
  )
}

/** The box a small screen frames for a Zone, including its label. */
export function zoneFocusBox(box: Box): Box {
  return { x: box.x, y: box.y - 28, w: box.w, h: box.h + 28 }
}

/** Shows `from`, then swaps to `to` at `at` ms. Without `at`, shows `to`. */
export function Swap({
  from,
  to,
  at,
}: {
  from: ReactNode
  to: ReactNode
  at?: number
}) {
  if (at === undefined) {
    return <>{to}</>
  }
  return (
    <span className={styles.swap}>
      <span className={styles.swapOut} style={delay(at)}>
        {from}
      </span>
      <span className={styles.swapIn} style={delay(at + 120)}>
        {to}
      </span>
    </span>
  )
}

/** Small caps title above a pane inside a Zone. */
export function PaneTitle({
  children,
  tone = "default",
}: {
  children: ReactNode
  tone?: "default" | "new"
}) {
  return (
    <p
      className={cn(
        "mb-2 font-mono text-[11px] tracking-widest uppercase",
        tone === "new" ? "text-primary" : "text-muted-foreground"
      )}
    >
      {children}
    </p>
  )
}

/** A key of Packet colours, shown in the Stage corner. */
export function PacketLegend({
  items,
}: {
  items: { label: string; color: string }[]
}) {
  return (
    <>
      {items.map((item) => (
        <span
          key={item.label}
          className="flex items-center gap-1.5 rounded-md border border-border bg-surface-2/90 px-2 py-1 font-mono text-[11px] text-foreground"
        >
          <span
            className="size-2 rounded-full"
            style={{ background: item.color }}
          />
          {item.label}
        </span>
      ))}
    </>
  )
}

/** A mouse cursor that glides in and clicks, with a ripple on the target. */
export function Click({ at, color = "var(--fuchsia)" }: { at: number; color?: string }) {
  return (
    <>
      <span
        className={styles.ripple}
        style={{ ...delay(at + 420), borderColor: color }}
      />
      <svg
        viewBox="0 0 24 24"
        className={styles.cursor}
        style={{ right: -10, bottom: -14, ...delay(at) }}
        aria-hidden="true"
      >
        <path
          d="M4 2 L4 19 L8.5 14.8 L11.5 21.5 L14.2 20.3 L11.3 13.7 L17.5 13.5 Z"
          fill="var(--surface-1)"
          stroke="var(--line)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </>
  )
}

export { styles as stageStyles }
