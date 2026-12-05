import type { ReactNode } from "react"
import { SquareFunctionIcon, TriangleAlertIcon } from "lucide-react"

import {
  CARD_Y,
  DIRECT_CALL,
  NODE_STAGGER_MS,
  PRODUCTS,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  planScene,
  type CveScene as Scene,
  type PacketKind,
  type ZoneId,
} from "@/lib/lessons/components-vs-elements/scene"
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
  Zone,
  delay,
  dimState,
  stageStyles,
} from "./stage/stage"
import styles from "./components-scene.module.css"

export function ComponentsScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined ? plan.zoneAt.components : undefined
  const dimmed = (zone: ZoneId) =>
    dimState(scene.focus, previous?.focus, previous !== undefined, zone)

  return (
    <StageWorld world={WORLD}>
      <ConnectorLayer world={WORLD}>
        {(Object.keys(ROUTES) as PacketKind[]).map((kind) => {
          const packet = plan.packets.find((item) => item.kind === kind)
          return (
            <Connector
              key={kind}
              path={ROUTES[kind].path}
              color={PACKET_COLORS.render}
              active={packet !== undefined}
              activeAt={packet?.start}
              appearAt={
                opening === undefined
                  ? undefined
                  : opening + OPENING_STAGGER_MS + CONNECTOR_SETTLE_MS
              }
              muted={kind === "renderRow" && scene.components.calledDirectly}
            />
          )
        })}
      </ConnectorLayer>

      <Zone box={ZONES.components} label="Components" dimmed={dimmed("components")} enterAt={opening}>
        <ComponentCards scene={scene} previous={previous} at={plan.packets[0]?.start} />
      </Zone>

      <Zone
        box={ZONES.tree}
        label="Element tree"
        dimmed={dimmed("tree")}
        enterAt={opening === undefined ? undefined : opening + OPENING_STAGGER_MS}
      >
        <TreePane scene={scene} previous={previous} plan={plan} />
      </Zone>

      {plan.packets.map((packet, index) => (
        <Packet
          key={`${packet.kind}-${index}`}
          packet={packet}
          path={ROUTES[packet.kind].path}
          color={PACKET_COLORS.render}
          label="render"
        />
      ))}
    </StageWorld>
  )
}

function FunctionCard({
  name,
  top,
  muted,
  children,
}: {
  name: string
  top: number
  muted?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "absolute inset-x-4 rounded-xl border border-line/40 bg-surface-1 px-3.5 py-3 transition-opacity duration-500",
        muted && "opacity-45"
      )}
      style={{ top }}
    >
      <div className="mb-2 flex items-center gap-2.5">
        <span className="grid size-7 place-items-center rounded-lg bg-fuchsia/15 text-fuchsia">
          <SquareFunctionIcon className="size-4" />
        </span>
        <p className="font-mono text-[15px] font-semibold text-heading">{name}</p>
      </div>
      <div className="flex flex-col gap-1 font-mono text-[12.5px] text-muted-foreground">
        {children}
      </div>
    </div>
  )
}

function ComponentCards({
  scene,
  previous,
  at,
}: {
  scene: Scene
  previous?: Scene
  at?: number
}) {
  const direct = Boolean(scene.components.calledDirectly)
  const changed = previous !== undefined && Boolean(previous.components.calledDirectly) !== direct
  const swap = changed ? cn(stageStyles.enterRow) : undefined
  const zoneTop = ZONES.components.y
  return (
    <>
      <FunctionCard name="ProductList" top={CARD_Y.list - zoneTop - 55}>
        <span>returns {"<ul>"} of rows</span>
        {direct ? (
          <span key="direct" className={cn("text-destructive", swap)} style={delay(at)}>
            {DIRECT_CALL} for each product
          </span>
        ) : (
          <span key="element" className={swap} style={changed ? delay(at) : undefined}>
            {"<ProductRow key name likes />"}
          </span>
        )}
      </FunctionCard>
      <FunctionCard name="ProductRow" top={CARD_Y.row - zoneTop - 60} muted={direct}>
        <span>
          props: <span className="text-heading">name, likes</span>
        </span>
        <span>
          returns <span className="text-primary">{"<li>"}</span>
        </span>
        <span className="mt-1 text-[11.5px] opacity-80">
          {direct ? "called as a plain helper" : "written once, used 3 times"}
        </span>
      </FunctionCard>
    </>
  )
}

type Motion = {
  /** When the ul and the ProductRow shells build in. */
  shellAt?: number
  /** When each row's returned Host elements build in. */
  innerAt?: number
  mark?: Scene["mark"]
  markAt?: number
}

function TreePane({
  scene,
  previous,
  plan,
}: {
  scene: Scene
  previous?: Scene
  plan: ReturnType<typeof planScene>
}) {
  const { mode } = scene.tree
  if (mode === "empty") {
    return (
      <div className="grid h-full place-items-center p-5">
        <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-line/25 text-center font-mono text-[14px] text-muted-foreground">
          <span>
            no elements yet
            <br />
            <span className="text-[12px] opacity-70">nothing has rendered</span>
          </span>
        </div>
      </div>
    )
  }
  const enters = scene.tree.enters
  // Leaving the inlined tree rebuilds the whole tree, even on a Step that only renders the rows.
  const rebuilt = previous !== undefined && previous.tree.mode === "inlined" && mode !== "inlined"
  const motion: Motion = {
    shellAt: enters ? (plan.treeAt.renderList ?? (rebuilt ? 0 : undefined)) : undefined,
    innerAt: enters ? (plan.treeAt.renderRow ?? plan.treeAt.renderList) : undefined,
    mark: scene.mark,
    markAt: plan.markAt,
  }
  const title =
    mode === "folded"
      ? "after rendering ProductList"
      : mode === "inlined"
        ? "ProductRow() called directly"
        : "after rendering every ProductRow"

  return (
    <div className="flex h-full flex-col px-5 pt-4">
      <PaneTitle>{title}</PaneTitle>
      <HostBox type="ul" index={0} motion={motion} at={motion.shellAt}>
        {PRODUCTS.map((product, index) =>
          mode === "inlined" ? (
            <Li key={product.name} index={index} motion={motion} at={motion.shellAt} />
          ) : (
            <ComponentBox key={product.name} index={index} motion={motion} unfolded={mode === "unfolded"} />
          )
        )}
      </HostBox>
      {mode === "inlined" && (
        <p
          className={cn(
            "mt-4 flex items-start gap-2 rounded-lg border border-destructive/60 bg-destructive/10 px-3 py-2 font-mono text-[12.5px] leading-snug text-destructive",
            motion.shellAt !== undefined && stageStyles.enter
          )}
          style={delay(motion.shellAt === undefined ? undefined : motion.shellAt + 600)}
        >
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
          No ProductRow elements: no key, no ProductRow in the tree.
        </p>
      )}
    </div>
  )
}

function enter(at: number | undefined, offset: number) {
  return at === undefined ? undefined : at + offset
}

function KindBadge({ kind, motion, order }: { kind: "host" | "component"; motion: Motion; order: number }) {
  if (motion.mark !== "kinds" || motion.markAt === undefined) {
    return null
  }
  return (
    <span
      className={cn(styles.badge, kind === "component" ? styles.badgeComponent : styles.badgeHost)}
      style={delay(motion.markAt + order * 120)}
    >
      {kind === "host" ? 'host · "string" type' : "component · function type"}
    </span>
  )
}

/** Host elements light up together when the Step is about what reaches the DOM. */
function hostLight(motion: Motion) {
  return motion.mark === "host" && motion.markAt !== undefined
}

function HostBox({
  type,
  index,
  motion,
  at,
  children,
}: {
  type: string
  index: number
  motion: Motion
  at?: number
  children: ReactNode
}) {
  const lit = hostLight(motion)
  return (
    <div
      className={cn(
        stageStyles.box,
        "gap-2",
        at !== undefined && stageStyles.enterRow,
        lit && at === undefined && styles.hostLit
      )}
      style={at !== undefined ? delay(at) : lit ? delay(motion.markAt) : undefined}
    >
      <div className="flex items-center gap-2 px-1">
        <span className="text-primary">&lt;{type}&gt;</span>
        <KindBadge kind="host" motion={motion} order={index} />
      </div>
      <div className="flex flex-col items-stretch gap-2">{children}</div>
    </div>
  )
}

function Li({ index, motion, at }: { index: number; motion: Motion; at?: number }) {
  const product = PRODUCTS[index]
  const base = enter(at, index * ROW_STAGGER_MS)
  const lit = hostLight(motion)
  const litStyle = lit ? delay(motion.markAt) : undefined
  const piece = (offset: number) =>
    base !== undefined ? delay(base + offset * NODE_STAGGER_MS) : litStyle
  const pieceClass = cn(base !== undefined && stageStyles.enterRow, base === undefined && lit && styles.hostLit)
  return (
    <div
      className={cn(stageStyles.box, pieceClass)}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, ...piece(0) }}
    >
      <span className="px-1 text-primary">&lt;li&gt;</span>
      <span className={cn(stageStyles.chip, pieceClass)} style={piece(1)}>
        <span className="text-primary">&lt;span&gt;</span>
        <span className="text-muted-foreground">&quot;{product.name}&quot;</span>
      </span>
      <span className={cn(stageStyles.chip, pieceClass)} style={piece(2)}>
        <span className="text-primary">&lt;button&gt;</span>
        <span className="text-muted-foreground">♥ {product.likes}</span>
      </span>
    </div>
  )
}

function ComponentBox({
  index,
  motion,
  unfolded,
}: {
  index: number
  motion: Motion
  unfolded: boolean
}) {
  const product = PRODUCTS[index]
  const at = enter(motion.shellAt, (index + 1) * NODE_STAGGER_MS)
  const innerAt = unfolded ? enter(motion.innerAt, 0) : undefined
  const recede = hostLight(motion)
  return (
    <div
      className={cn(
        styles.component,
        at !== undefined && stageStyles.enterRow,
        recede && at === undefined && styles.recede
      )}
      style={at !== undefined ? delay(at) : recede ? delay(motion.markAt) : undefined}
    >
      <div className="flex items-center gap-2 px-1">
        <span className="font-semibold text-fuchsia">&lt;ProductRow&gt;</span>
        <span className="text-muted-foreground">
          name=&quot;{product.name}&quot; likes={product.likes}
        </span>
        <KindBadge kind="component" motion={motion} order={index + 1} />
      </div>
      {unfolded ? (
        <Li index={index} motion={motion} at={innerAt} />
      ) : (
        <span className="px-1 text-[12px] text-muted-foreground italic">not rendered yet</span>
      )}
    </div>
  )
}

export function ComponentsLegend() {
  return (
    <PacketLegend
      items={[
        { label: "render", color: PACKET_COLORS.render },
        { label: "host element", color: "var(--primary)" },
        { label: "component element", color: "var(--fuchsia)" },
      ]}
    />
  )
}
