import type { CSSProperties } from "react"
import { GlobeIcon, HeartIcon, SquareFunctionIcon } from "lucide-react"

import {
  PACKET_LABELS,
  PHASE_SPOTS,
  PRODUCTS,
  ROUTES,
  WORLD,
  ZONES,
  planScene,
  type PacketKind,
  type RenderScene as Scene,
  type ZoneId,
} from "@/lib/lessons/how-a-render-works/scene"
import { CONNECTOR_SETTLE_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
import { cn } from "@/lib/utils"

import { ElementNode, walkOrder, type El } from "./stage/element-node"
import {
  Click,
  Connector,
  ConnectorLayer,
  PACKET_COLORS,
  Packet,
  PacketLegend,
  PaneTitle,
  SETTLED,
  StageWorld,
  Swap,
  Zone as StageZone,
  delay,
  dimState as stageDimState,
  stageStyles,
  type DimState,
} from "./stage/stage"
import styles from "./render-scene.module.css"

function sameLikes(
  a: number[] | null | undefined,
  b: number[] | null | undefined
) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
}

export function RenderScene({
  scene,
  previous,
}: {
  scene: Scene
  previous?: Scene
}) {
  const plan = planScene(scene)
  const activeKinds = new Set(scene.packets)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {(Object.keys(ROUTES) as PacketKind[])
          .filter((kind) => kind !== "compare" || scene.tree.mode === "split")
          .map((kind) => {
            const active = activeKinds.has(kind) || scene.recap
            const packet = plan.packets.find((item) => item.kind === kind)
            const appears =
              kind === "compare" &&
              previous !== undefined &&
              previous.tree.mode !== "split"
            // On the opening Step a Connector fades in once both Zones it joins have landed.
            const landed = openingAt(scene, previous, kind === "render" ? 1 : 2)
            const appearAt =
              landed !== undefined ? landed + CONNECTOR_SETTLE_MS : appears ? 0 : undefined
            return (
              <Connector
                key={kind}
                path={ROUTES[kind].path}
                color={PACKET_COLORS[kind]}
                active={active}
                activeAt={packet?.start}
                appearAt={appearAt}
                muted={kind === "setState" && !active}
              />
            )
          })}
      </ConnectorLayer>

      <ComponentZone
        scene={scene}
        previous={previous}
        at={plan.zoneAt.component}
        dimmed={dimState(scene, previous, "component")}
      />
      <TreeZone
        scene={scene}
        previous={previous}
        at={plan.zoneAt.tree}
        markAt={plan.markAt}
        dimmed={dimState(scene, previous, "tree")}
      />
      <DomZone
        scene={scene}
        previous={previous}
        at={plan.zoneAt.dom}
        clickAt={plan.clickAt}
        dimmed={dimState(scene, previous, "dom")}
      />

      {plan.packets.map((packet, index) => (
        <Packet
          key={`${packet.kind}-${index}`}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={PACKET_COLORS[packet.kind]}
          label={PACKET_LABELS[packet.kind]}
        />
      ))}

      {scene.recap && <Recap />}
    </StageWorld>
  )
}

function dimState(scene: Scene, previous: Scene | undefined, zone: ZoneId) {
  return stageDimState(scene.focus, previous?.focus, previous !== undefined, zone)
}

function Zone({
  id,
  ...props
}: Omit<Parameters<typeof StageZone>[0], "box"> & { id: ZoneId }) {
  return <StageZone box={ZONES[id]} {...props} />
}

function LikeChips({ likes }: { likes: number[] | null }) {
  if (!likes) {
    return <span className="text-muted-foreground italic">not created yet</span>
  }
  return (
    <span className="flex gap-1.5">
      {likes.map((count, index) => (
        <span
          key={index}
          className="grid h-7 min-w-7 place-items-center rounded-md border border-line/25 bg-surface-1 px-1.5 text-heading"
        >
          {count}
        </span>
      ))}
    </span>
  )
}

function ComponentZone({
  scene,
  previous,
  at,
  dimmed,
}: {
  scene: Scene
  previous?: Scene
  at?: number
  dimmed: DimState
}) {
  const { component } = scene
  const before = previous?.component
  const likesChanged =
    before !== undefined && !sameLikes(before.likes, component.likes)
  const rendersChanged =
    before !== undefined && before.renders !== component.renders
  const swapAt = at ?? pendingRenderAt(scene, 0)

  return (
    <Zone
      id="component"
      label="Component"
      dimmed={dimmed}
      enterAt={component.enters ? at : undefined}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2.5 border-b border-line/25 px-4 py-3">
          <span className="grid size-8 place-items-center rounded-lg bg-primary/15 text-primary">
            <SquareFunctionIcon className="size-[18px]" />
          </span>
          <div>
            <p className="font-mono text-[15px] font-semibold text-heading">
              ProductList
            </p>
            <p className="font-mono text-[12px] text-muted-foreground">
              function component
            </p>
          </div>
        </div>
        <dl className="flex flex-1 flex-col gap-4 px-4 py-4 font-mono text-[13.5px]">
          <div>
            <dt className="mb-1.5 text-[11px] tracking-widest text-muted-foreground uppercase">
              state · likes
            </dt>
            <dd
              className={cn("w-fit rounded-md", likesChanged && stageStyles.flash)}
              style={likesChanged ? delay(swapAt) : undefined}
            >
              {likesChanged ? (
                <Swap
                  from={<LikeChips likes={before.likes} />}
                  to={<LikeChips likes={component.likes} />}
                  at={swapAt}
                />
              ) : (
                <LikeChips likes={component.likes} />
              )}
            </dd>
          </div>
          <div>
            <dt className="mb-1.5 text-[11px] tracking-widest text-muted-foreground uppercase">
              times rendered
            </dt>
            <dd className="font-heading text-[28px] leading-none font-semibold text-heading">
              {rendersChanged ? (
                <Swap
                  from={before.renders}
                  to={component.renders}
                  at={pendingRenderAt(scene, swapAt)}
                />
              ) : (
                component.renders
              )}
            </dd>
          </div>
        </dl>
        <p className="border-t border-line/25 px-4 py-2.5 font-mono text-[12px] text-muted-foreground">
          props → <span className="text-primary">elements</span>
        </p>
      </div>
    </Zone>
  )
}

/** On the opening Step, the Zones after the Component pop in behind it. */
function openingAt(scene: Scene, previous: Scene | undefined, slot: number) {
  const start = planScene(scene).zoneAt.component
  return previous === undefined && scene.component.enters && start !== undefined
    ? start + slot * OPENING_STAGGER_MS
    : undefined
}

/** The render count ticks up when the render Packet leaves the component. */
function pendingRenderAt(scene: Scene, fallback: number) {
  const plan = planScene(scene)
  return (
    plan.packets.find((packet) => packet.kind === "render")?.start ?? fallback
  )
}

function buildTree(likes: number[]): El {
  return {
    id: "ul",
    type: "ul",
    children: PRODUCTS.map((name, index) => ({
      id: `li-${index}`,
      type: "li",
      detail: `key="${name.toLowerCase()}"`,
      children: [
        { id: `name-${index}`, type: "span", detail: `"${name}"` },
        {
          id: `button-${index}`,
          type: "button",
          children: [
            {
              id: `count-${index}`,
              type: "span",
              detail: String(likes[index]),
            },
          ],
        },
      ],
    })),
  }
}

function changedIds(previous: number[], next: number[]) {
  return new Set(
    next.flatMap((count, index) =>
      count !== previous[index] ? [`count-${index}`] : []
    )
  )
}

function TreeZone({
  scene,
  previous,
  at,
  markAt,
  dimmed,
}: {
  scene: Scene
  previous?: Scene
  at?: number
  markAt?: number
  dimmed: DimState
}) {
  const { tree } = scene
  // A tree that takes a new shape builds itself in again rather than appearing all at once.
  const reshaped = previous !== undefined && previous.tree.mode !== tree.mode
  const enterAt = tree.enters ? at : reshaped ? 0 : undefined

  return (
    <Zone
      id="tree"
      label="Element tree"
      dimmed={dimmed}
      enterAt={openingAt(scene, previous, 1)}
    >
      {tree.mode === "empty" && (
        <div
          className={cn(
            "grid h-full place-items-center p-5",
            reshaped && stageStyles.enter
          )}
        >
          <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 text-center font-mono text-[14px] text-muted-foreground">
            <span>
              no elements yet
              <br />
              <span className="text-[12px] opacity-70">
                React hasn&apos;t called the component
              </span>
            </span>
          </div>
        </div>
      )}

      {tree.mode === "single" && tree.likes && (
        <div className="px-4 pt-4">
          <PaneTitle>plain {"{ type, props }"} objects</PaneTitle>
          <ElementNode
            node={buildTree(tree.likes)}
            motion={{
              order: walkOrder(buildTree(tree.likes)),
              enterAt,
              wide: true,
            }}
          />
        </div>
      )}

      {tree.mode === "split" && tree.likes && tree.previous && (
        <SplitTrees
          previous={tree.previous}
          next={tree.likes}
          enterAt={enterAt}
          oldEnterAt={reshaped ? 0 : undefined}
          showChanges={tree.showChanges}
          markAt={markAt}
        />
      )}
    </Zone>
  )
}

function SplitTrees({
  previous,
  next,
  enterAt,
  oldEnterAt,
  showChanges,
  markAt,
}: {
  previous: number[]
  next: number[]
  enterAt?: number
  oldEnterAt?: number
  showChanges?: boolean
  markAt?: number
}) {
  const changed = showChanges ? changedIds(previous, next) : undefined
  // Marks are already settled when they appeared in an earlier Step.
  const marksAt = showChanges ? (markAt ?? SETTLED) : undefined
  const oldTree = buildTree(previous)
  const newTree = buildTree(next)
  return (
    <div className="grid h-full grid-cols-[1fr_28px_1fr] px-3 pt-4">
      <div className="min-w-0 opacity-85">
        <PaneTitle>current · render #1</PaneTitle>
        <ElementNode
          node={oldTree}
          motion={{
            order: walkOrder(oldTree),
            enterAt: oldEnterAt,
            changed,
            tone: "old",
            markAt: marksAt,
          }}
        />
      </div>
      <div aria-hidden="true" />
      <div className="min-w-0">
        <PaneTitle tone="new">new · render #2</PaneTitle>
        <ElementNode
          node={newTree}
          motion={{
            order: walkOrder(newTree),
            enterAt,
            changed,
            tone: "new",
            markAt: marksAt,
          }}
        />
      </div>
    </div>
  )
}

function DomZone({
  scene,
  previous,
  at,
  clickAt,
  dimmed,
}: {
  scene: Scene
  previous?: Scene
  at?: number
  clickAt?: number
  dimmed: DimState
}) {
  const { dom } = scene
  const likes = dom.likes
  const before = previous?.dom.likes
  const enterAt = dom.enters ? at : undefined

  return (
    <Zone
      id="dom"
      label="Real DOM"
      dimmed={dimmed}
      enterAt={openingAt(scene, previous, 2)}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-line/25 bg-surface-1 px-3 py-2">
          <span className="flex gap-1">
            <i className="size-2 rounded-full bg-destructive/80" />
            <i className="size-2 rounded-full bg-warning/80" />
            <i className="size-2 rounded-full bg-positive/80" />
          </span>
          <span className="flex flex-1 items-center gap-1.5 rounded-md bg-surface-0 px-2 py-1 font-mono text-[11.5px] text-muted-foreground">
            <GlobeIcon className="size-3" />
            shop.example
          </span>
        </div>

        {!likes ? (
          <div className="grid flex-1 place-items-center p-4 text-center font-mono text-[12px] text-muted-foreground">
            <span>
              blank page
              <br />
              <span className="text-[11px] opacity-70">
                nothing committed yet
              </span>
            </span>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-2 p-3.5">
            <p
              className={cn(
                "mb-0.5 font-heading text-[16px] font-semibold text-heading",
                enterAt !== undefined && stageStyles.enterRow
              )}
              style={delay(enterAt)}
            >
              Products
            </p>
            {PRODUCTS.map((name, index) => {
              const patched = dom.patch === index
              const clicked = dom.click === index
              return (
                <div
                  key={name}
                  className={cn(
                    "flex items-center justify-between rounded-lg border border-line/25 bg-surface-1 px-3 py-2",
                    enterAt !== undefined && stageStyles.enterRow
                  )}
                  style={
                    enterAt !== undefined
                      ? delay(enterAt + 80 + index * 120)
                      : undefined
                  }
                >
                  <span className="text-[14.5px] text-heading">{name}</span>
                  <span className="relative">
                    <span
                      className={cn(
                        "flex items-center gap-1.5 rounded-md border border-line/25 bg-surface-2 px-2 py-1 font-mono text-[13.5px] text-heading",
                        patched && stageStyles.flash
                      )}
                      style={patched ? delay(at) : undefined}
                    >
                      <HeartIcon className="size-3 fill-fuchsia text-fuchsia" />
                      {patched && before ? (
                        <Swap from={before[index]} to={likes[index]} at={at} />
                      ) : (
                        likes[index]
                      )}
                    </span>
                    {clicked && clickAt !== undefined && <Click at={clickAt} />}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Zone>
  )
}

function Recap() {
  const phases: {
    kind: PacketKind
    n: number
    label: string
    x: number
    y: number
  }[] = [
    { kind: "setState", n: 1, label: "Trigger", ...PHASE_SPOTS.trigger },
    { kind: "render", n: 2, label: "Render", ...PHASE_SPOTS.render },
    { kind: "commit", n: 3, label: "Commit", ...PHASE_SPOTS.commit },
  ]
  return (
    <>
      {phases.map((phase, index) => (
        <div
          key={phase.label}
          className={styles.phase}
          style={
            {
              left: phase.x,
              top: phase.y,
              "--packet-color": PACKET_COLORS[phase.kind],
              animationDelay: `${250 + index * 450}ms`,
            } as CSSProperties
          }
        >
          <b>{phase.n}</b>
          {phase.label}
        </div>
      ))}
    </>
  )
}

export function RenderLegend() {
  return (
    <PacketLegend
      // Comparing is part of rendering, so it has no colour of its own to explain.
      items={(Object.keys(PACKET_LABELS) as PacketKind[])
        .filter((kind) => kind !== "compare")
        .map((kind) => ({
          label: PACKET_LABELS[kind],
          color: PACKET_COLORS[kind],
        }))}
    />
  )
}
