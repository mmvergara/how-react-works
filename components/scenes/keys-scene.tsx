import type { ReactNode } from "react"

import {
  ADDED,
  DEALS,
  PRODUCTS,
  ROUTES,
  ROW_STAGGER_MS,
  WORLD,
  ZONES,
  compareKeys,
  planScene,
  rowsBefore,
  type KeyKind,
  type KeysScene as Scene,
  type Product,
  type ZoneId,
} from "@/lib/lessons/keys-and-lists/scene"
import { CONNECTOR_SETTLE_MS, LEAD_MS, OPENING_STAGGER_MS } from "@/lib/stage/timeline"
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
import styles from "./keys-scene.module.css"

export function KeysScene({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const plan = planScene(scene)
  const opening = previous === undefined ? plan.zoneAt.data : undefined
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

      <Zone box={ZONES.data} label="Data" dimmed={dimmed("data")} enterAt={opening}>
        <DataPane scene={scene} previous={previous} />
      </Zone>

      <Zone
        box={ZONES.tree}
        label="Element tree"
        dimmed={dimmed("tree")}
        enterAt={opening === undefined ? undefined : opening + OPENING_STAGGER_MS}
      >
        <TreePane scene={scene} plan={plan} />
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

/** A pane title that is new this Step, so it pops in with the pane's contents. */
function PaneHeading({
  at,
  tone,
  children,
}: {
  at?: number
  tone?: "default" | "new"
  children: ReactNode
}) {
  const motion = entrance(at, 0)
  return (
    <div className={motion.className} style={motion.style}>
      <PaneTitle tone={tone}>{children}</PaneTitle>
    </div>
  )
}

function DataArray({
  name,
  products,
  at,
  added,
}: {
  name: string
  products: Product[]
  /** When the whole array builds in. */
  at?: number
  /** When only the newly inserted product pops in. */
  added?: number
}) {
  return (
    <div>
      <PaneHeading at={at}>{name}</PaneHeading>
      <div className="flex flex-col gap-1.5">
        {products.map((product, index) => {
          const motion = entrance(product.id === ADDED.id ? (added ?? at) : at, index)
          return (
            <span
              key={product.id}
              className={cn(
                stageStyles.chip,
                product.id === ADDED.id && "border-primary",
                motion.className
              )}
              style={motion.style}
            >
              <span className="text-muted-foreground">id: {product.id}</span>
              <span className="text-heading">&quot;{product.name}&quot;</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

function DataPane({ scene, previous }: { scene: Scene; previous?: Scene }) {
  const { inserted, deals, enters } = scene.data
  const opening = previous === undefined && enters ? LEAD_MS : undefined
  const addedNow = inserted && (enters || !previous?.data.inserted)
  const dealsNow = deals && !previous?.data.deals
  return (
    <div className="flex h-full flex-col gap-6 px-5 pt-4">
      <DataArray
        name="products"
        products={inserted ? [ADDED, ...PRODUCTS] : PRODUCTS}
        at={opening}
        added={addedNow ? LEAD_MS : undefined}
      />
      {deals && <DataArray name="deals" products={DEALS} at={dealsNow ? LEAD_MS : undefined} />}
    </div>
  )
}

type Plan = ReturnType<typeof planScene>

function TreePane({ scene, plan }: { scene: Scene; plan: Plan }) {
  const { mode, keys = "id" } = scene.tree
  const at = plan.treeAt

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

  // A new shape remounts, so it builds in again.
  return (
    <div key={`${mode}-${keys}`} className="flex h-full flex-col px-5 pt-4">
      {mode === "list" && (
        <>
          <PaneHeading at={at}>the array map() returned</PaneHeading>
          <List products={PRODUCTS} at={at} order={0} markAt={plan.markAt} />
        </>
      )}
      {mode === "siblings" && (
        <>
          <PaneHeading at={at}>two lists, two sets of siblings</PaneHeading>
          <div className="flex flex-col gap-4">
            <List title="products" products={PRODUCTS} at={at} order={0} markAt={plan.markAt} />
            <List title="deals" products={DEALS} at={at} order={4} markAt={plan.markAt} />
          </div>
        </>
      )}
      {mode === "element" && <ElementAndProps at={at} />}
      {mode === "compare" && <Compare kind={keys} at={at} markAt={plan.markAt} />}
    </div>
  )
}

function KeyTag({ value, litAt }: { value: string; litAt?: number }) {
  return (
    <span className={cn(styles.key, litAt !== undefined && styles.keyLit)} style={delay(litAt)}>
      key=&quot;{value}&quot;
    </span>
  )
}

function List({
  title,
  products,
  at,
  order,
  markAt,
}: {
  title?: string
  products: Product[]
  at?: number
  order: number
  markAt?: number
}) {
  const box = entrance(at, order)
  return (
    <div className={cn(stageStyles.box, "gap-2", box.className)} style={box.style}>
      <div className="flex gap-2 px-1">
        <span className="text-primary">&lt;ul&gt;</span>
        {title && <span className="text-muted-foreground">{title}.map(…)</span>}
      </div>
      {products.map((product, index) => {
        const row = entrance(at, order + index + 1)
        return (
          <div
            key={product.id}
            className={cn(stageStyles.chip, "h-9 gap-2.5", row.className)}
            style={row.style}
          >
            <span className="font-semibold text-fuchsia">&lt;ProductRow&gt;</span>
            <KeyTag
              value={String(product.id)}
              litAt={markAt === undefined ? undefined : markAt + (order + index) * ROW_STAGGER_MS}
            />
            <span className="text-muted-foreground">name=&quot;{product.name}&quot;</span>
          </div>
        )
      })}
    </div>
  )
}

function Card({
  title,
  at,
  order,
  children,
}: {
  title: string
  at?: number
  order: number
  children: ReactNode
}) {
  const motion = entrance(at, order)
  return (
    <div className={cn(stageStyles.box, "gap-1.5 px-4 py-3", motion.className)} style={motion.style}>
      <PaneTitle>{title}</PaneTitle>
      {children}
    </div>
  )
}

function ElementAndProps({ at }: { at?: number }) {
  const desk = PRODUCTS[1]
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      <Card title="the element" at={at} order={0}>
        <span>{"{"}</span>
        <span className="pl-4">
          type: <span className="text-fuchsia">ProductRow</span>,
        </span>
        <span className="pl-4 text-fuchsia">key: &quot;{desk.id}&quot;,</span>
        <span className="pl-4">
          props: {"{"} name: &quot;{desk.name}&quot; {"}"}
        </span>
        <span>{"}"}</span>
      </Card>
      <Card title="what ProductRow receives" at={at} order={2}>
        <span>
          {"{"} name: &quot;{desk.name}&quot; {"}"}
        </span>
        <span className="mt-2 text-destructive">props.key → undefined</span>
      </Card>
    </div>
  )
}

const KEY_CODE: Record<KeyKind, string> = {
  id: "key={p.id}",
  index: "key={i}",
  random: "key={Math.random()}",
}

function Compare({ kind, at, markAt }: { kind: KeyKind; at?: number; markAt?: number }) {
  const row = "flex h-9 items-center gap-2.5 rounded-lg border border-line bg-surface-1 px-2.5 font-mono text-[13px] whitespace-nowrap"
  return (
    <>
      <PaneHeading at={at}>{KEY_CODE[kind]}</PaneHeading>
      <div className="grid grid-cols-[2fr_3fr] items-start gap-4">
        <div className="flex flex-col gap-2">
          <PaneHeading at={at}>last render</PaneHeading>
          {rowsBefore(kind).map((item, index) => {
            const motion = entrance(at, index)
            return (
              <div key={item.name} className={cn(row, motion.className)} style={motion.style}>
                <KeyTag value={item.key} />
                <span>{item.name}</span>
              </div>
            )
          })}
        </div>
        <div className="flex flex-col gap-2">
          <PaneHeading at={at} tone="new">this render</PaneHeading>
          {compareKeys(kind).map((item, index) => {
            const motion = entrance(at, index)
            return (
              <div key={item.name} className={cn(row, motion.className)} style={motion.style}>
                <KeyTag value={item.key} />
                <span>{item.name}</span>
                {markAt !== undefined && (
                  <span
                    className={cn(styles.verdict, styles[item.verdict])}
                    style={delay(markAt + index * ROW_STAGGER_MS)}
                  >
                    {item.verdict === "same"
                      ? "same item"
                      : item.verdict === "other"
                        ? `was ${item.named}`
                        : "never seen"}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

export function KeysLegend() {
  return (
    <PacketLegend
      items={[
        { label: "render", color: PACKET_COLORS.render },
        { label: "key", color: "var(--fuchsia)" },
      ]}
    />
  )
}
