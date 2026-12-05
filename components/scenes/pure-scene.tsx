import type { ReactNode } from "react"

import {
  COUNT_AFTER,
  NAMES,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  runCalls,
  type Call,
  type CallsMode,
  type PureScene as Scene,
  type ZoneId,
} from "@/lib/lessons/pure-components-and-strictmode/scene"
import {
  CLICK_MS,
  CONNECTOR_SETTLE_MS,
  LEAD_MS,
  OPENING_STAGGER_MS,
} from "@/lib/stage/timeline"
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
import styles from "./pure-scene.module.css"

export function PureScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined ? plan.zoneAt.outside : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)
  const packet = plan.packets[0]

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        <Connector
          path={ROUTES.render.path}
          color={PACKET_COLORS.render}
          active={packet !== undefined}
          activeAt={packet?.start}
          appearAt={
            opening === undefined
              ? undefined
              : opening + OPENING_STAGGER_MS + CONNECTOR_SETTLE_MS
          }
        />
      </ConnectorLayer>

      <Zone
        box={ZONES.outside}
        label="Outside the call"
        dimmed={dimmed("outside")}
        enterAt={opening}
      >
        <OutsidePane
          mode={scene.calls.mode}
          opening={opening === undefined ? undefined : LEAD_MS}
          markAt={plan.markAt}
        />
      </Zone>

      <Zone
        box={ZONES.calls}
        label="Component calls"
        dimmed={dimmed("calls")}
        enterAt={opening === undefined ? undefined : opening + OPENING_STAGGER_MS}
      >
        {/* A new shape remounts, so it builds in again. */}
        <div key={scene.calls.mode} className="flex h-full flex-col px-5 pt-4">
          <CallsPane mode={scene.calls.mode} at={plan.callsAt} markAt={plan.markAt} />
        </div>
      </Zone>

      {packet && (
        <Packet packet={packet} path={ROUTES.render.path} color={PACKET_COLORS.render} label="render" />
      )}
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

function OutsidePane({
  mode,
  opening,
  markAt,
}: {
  mode: CallsMode
  opening?: number
  markAt?: number
}) {
  const count = COUNT_AFTER[mode]
  // Only the impure scenarios write to `count`; the pure ones start from 0 and
  // leave it alone, so resetting the scenario isn't a change to animate.
  const mutates = mode === "again" || mode === "strict"
  const before = mutates ? 0 : count
  const changed = mutates && before !== count
  return (
    <div className="flex h-full flex-col gap-6 px-5 pt-4">
      <Pop at={opening}>
        <PaneTitle>a variable outside</PaneTitle>
        <span
          key={mode}
          className={cn(stageStyles.chip, changed && stageStyles.flash)}
          style={delay(changed ? markAt : undefined)}
        >
          let count =
          <span className="font-semibold text-heading">
            <Swap from={before} to={count} at={changed ? markAt : undefined} />
          </span>
        </span>
      </Pop>
      <div>
        <Pop at={opening} order={1}>
          <PaneTitle>products</PaneTitle>
        </Pop>
        <div className="flex flex-col items-start gap-1.5">
          {NAMES.map((name, index) => (
            <Pop key={name} at={opening} order={index + 2} className={stageStyles.chip}>
              &quot;{name}&quot;
            </Pop>
          ))}
        </div>
      </div>
    </div>
  )
}

function Verdict({
  tone,
  at,
  children,
}: {
  tone: "good" | "bad" | "muted"
  at?: number
  children: ReactNode
}) {
  return (
    <span className={cn(styles.verdict, styles[tone])} style={delay(at)}>
      {children}
    </span>
  )
}

const row =
  "flex h-10 items-center gap-2.5 rounded-lg border border-line bg-surface-1 px-3 font-mono text-[13px] whitespace-nowrap"

function CallRow({
  component,
  props,
  number,
  name,
  at,
  order,
  children,
}: {
  component: "Tag" | "PureTag"
  props: string
  number: number
  name: string
  at?: number
  order: number
  children?: ReactNode
}) {
  return (
    <Pop at={at} order={order} className={row}>
      <span className="font-semibold text-fuchsia">{component}</span>
      <span className="text-muted-foreground">({props})</span>
      <span>→</span>
      <span className="text-heading">
        &lt;li&gt;#{number} {name}&lt;/li&gt;
      </span>
      {children}
    </Pop>
  )
}

function CallsPane({ mode, at, markAt }: { mode: CallsMode; at?: number; markAt?: number }) {
  const markFor = (order: number) =>
    markAt === undefined ? undefined : markAt + order * ROW_STAGGER_MS

  if (mode === "same" || mode === "again") {
    const pure = mode === "same"
    return (
      <>
        <Pop at={at}>
          <PaneTitle>the same props, twice</PaneTitle>
        </Pop>
        <div className="flex flex-col gap-2">
          {[0, 1].map((call) => (
            <CallRow
              key={call}
              component={pure ? "PureTag" : "Tag"}
              props={pure ? '{ name: "Lamp", number: 1 }' : '{ name: "Lamp" }'}
              number={pure ? 1 : call + 1}
              name="Lamp"
              at={at}
              order={call}
            >
              {call === 1 && (
                <Verdict tone={pure ? "good" : "bad"} at={markAt}>
                  {pure ? "same" : "different"}
                </Verdict>
              )}
            </CallRow>
          ))}
        </div>
      </>
    )
  }

  if (mode === "props") {
    return (
      <>
        <Pop at={at}>
          <PaneTitle>one call per product</PaneTitle>
        </Pop>
        <div className="flex flex-col gap-2">
          {runCalls("pure", false).map((call, index) => (
            <CallRow
              key={call.name}
              component="PureTag"
              props={`{ name: "${call.name}", number: ${call.number} }`}
              number={call.number}
              name={call.name}
              at={at}
              order={index}
            />
          ))}
        </div>
      </>
    )
  }

  if (mode === "strict" || mode === "strict-pure") {
    return <Doubled pure={mode === "strict-pure"} at={at} markFor={markFor} />
  }

  if (mode === "local") {
    return (
      <>
        <Pop at={at}>
          <PaneTitle>inside one call of Shelf</PaneTitle>
        </Pop>
        <Pop at={at} className={cn(stageStyles.box, "gap-2 px-3 py-3")}>
          <span>const rows = [];</span>
          {NAMES.map((name, index) => (
            <Pop key={name} at={at} order={index + 1} className={cn(stageStyles.chip, "h-9")}>
              <span className="text-positive">rows.push</span>
              <span className="text-fuchsia">&lt;PureTag&gt;</span>
              <span className="text-muted-foreground">name=&quot;{name}&quot;</span>
            </Pop>
          ))}
          <Pop at={at} order={4} className="flex items-center gap-3">
            <span>return … &lt;ul&gt;{"{rows}"}&lt;/ul&gt;</span>
            <Verdict tone="good" at={markAt}>
              made in this call
            </Verdict>
          </Pop>
        </Pop>
      </>
    )
  }

  const clickedAt = markAt === undefined ? undefined : markAt + CLICK_MS
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      <Pop at={at} className={cn(stageStyles.box, "gap-2 px-4 py-3")}>
        <PaneTitle>while rendering</PaneTitle>
        <span>Shelf() returns</span>
        <Pop at={at} order={1} className="relative self-start">
          <span className={cn(stageStyles.chip, "h-9")}>&lt;button&gt;Print&lt;/button&gt;</span>
          {markAt !== undefined && <Click at={markAt} color="var(--primary)" />}
        </Pop>
        <Pop at={at} order={2} className="text-muted-foreground">
          handlePrint: not run
        </Pop>
      </Pop>
      <Pop at={at} order={1} className={cn(stageStyles.box, "gap-2 px-4 py-3")}>
        <PaneTitle>on click</PaneTitle>
        <span>handlePrint()</span>
        <span className="flex h-9 items-center">
          <Verdict tone="good" at={clickedAt}>
            window.print() runs
          </Verdict>
        </span>
      </Pop>
    </div>
  )
}

function Doubled({
  pure,
  at,
  markFor,
}: {
  pure: boolean
  at?: number
  markFor: (order: number) => number | undefined
}) {
  const calls: Call[] = runCalls(pure ? "pure" : "impure", true)
  return (
    <>
      <Pop at={at}>
        <PaneTitle>in development: two calls each</PaneTitle>
      </Pop>
      <div className="flex flex-col gap-1.5">
        {calls.map((call, index) => (
          <CallRow
            key={`${call.name}-${call.extra}`}
            component={pure ? "PureTag" : "Tag"}
            props={
              pure
                ? `{ name: "${call.name}", number: ${call.number} }`
                : `{ name: "${call.name}" }`
            }
            number={call.number}
            name={call.name}
            at={at}
            order={index}
          >
            <Verdict
              tone={call.extra ? "muted" : pure ? "good" : "bad"}
              at={markFor(index)}
            >
              {call.extra ? "1st call" : "on the page"}
            </Verdict>
          </CallRow>
        ))}
      </div>
    </>
  )
}

export function PureLegend() {
  return <PacketLegend items={[{ label: "render", color: PACKET_COLORS.render }]} />
}
