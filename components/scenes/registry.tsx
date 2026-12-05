import type { ComponentType, ReactNode } from "react"

import type { Box } from "@/components/lesson/stage-viewport"
import {
  WORLD as RENDER_WORLD,
  ZONES as RENDER_ZONES,
  type RenderScene as RenderSceneData,
} from "@/lib/lessons/how-a-render-works/scene"

import {
  WORLD as CVE_WORLD,
  ZONES as CVE_ZONES,
  type CveScene as CveSceneData,
} from "@/lib/lessons/components-vs-elements/scene"
import {
  WORLD as CONTEXT_WORLD,
  ZONES as CONTEXT_ZONES,
  type ContextScene as ContextSceneData,
} from "@/lib/lessons/context/scene"
import {
  WORLD as JSX_WORLD,
  ZONES as JSX_ZONES,
  type JsxScene as JsxSceneData,
} from "@/lib/lessons/jsx-to-elements/scene"
import {
  WORLD as KEYS_WORLD,
  ZONES as KEYS_ZONES,
  type KeysScene as KeysSceneData,
} from "@/lib/lessons/keys-and-lists/scene"
import {
  WORLD as PRESERVE_WORLD,
  ZONES as PRESERVE_ZONES,
  type PreserveScene as PreserveSceneData,
} from "@/lib/lessons/preserving-and-resetting-state/scene"
import {
  WORLD as PURE_WORLD,
  ZONES as PURE_ZONES,
  type PureScene as PureSceneData,
} from "@/lib/lessons/pure-components-and-strictmode/scene"
import {
  WORLD as REFS_WORLD,
  ZONES as REFS_ZONES,
  type RefsScene as RefsSceneData,
} from "@/lib/lessons/refs/scene"
import {
  WORLD as UI_TREE_WORLD,
  ZONES as UI_TREE_ZONES,
  type UiTreeScene as UiTreeSceneData,
} from "@/lib/lessons/your-ui-as-a-tree/scene"
import {
  WORLD as BATCH_WORLD,
  ZONES as BATCH_ZONES,
  type BatchScene as BatchSceneData,
} from "@/lib/lessons/setstate-and-batching/scene"

import {
  WORLD as MEMORY_WORLD,
  ZONES as MEMORY_ZONES,
  type MemoryScene as MemorySceneData,
} from "@/lib/lessons/state-is-a-hooks-memory/scene"

import {
  WORLD as RERENDER_WORLD,
  ZONES as RERENDER_ZONES,
  type ReRenderScene as ReRenderSceneData,
} from "@/lib/lessons/why-a-component-re-renders/scene"

import {
  WORLD as SNAPSHOT_WORLD,
  ZONES as SNAPSHOT_ZONES,
  type SnapshotScene as SnapshotSceneData,
} from "@/lib/lessons/state-as-a-snapshot/scene"

import {
  WORLD as IMMUTABLE_WORLD,
  ZONES as IMMUTABLE_ZONES,
  type ImmutableScene as ImmutableSceneData,
} from "@/lib/lessons/immutable-updates/scene"

import {
  WORLD as USEEFFECT_WORLD,
  ZONES as USEEFFECT_ZONES,
  type UseEffectScene as UseEffectSceneData,
} from "@/lib/lessons/useeffect-timing/scene"

import { BatchingLegend, BatchingScene } from "./batching-scene"
import { ComponentsLegend, ComponentsScene } from "./components-scene"
import { ContextLegend, ContextScene } from "./context-scene"
import { ImmutableLegend, ImmutableScene } from "./immutable-scene"
import { JsxLegend, JsxScene } from "./jsx-scene"
import { KeysLegend, KeysScene } from "./keys-scene"
import { MemoryLegend, MemoryScene } from "./memory-scene"
import { PreserveLegend, PreserveScene } from "./preserve-scene"
import { PureLegend, PureScene } from "./pure-scene"
import { RefsLegend, RefsScene } from "./refs-scene"
import { RenderLegend, RenderScene } from "./render-scene"
import { ReRenderLegend, ReRenderScene } from "./rerender-scene"
import { SnapshotLegend, SnapshotScene } from "./snapshot-scene"
import { UiTreeLegend, UiTreeScene } from "./ui-tree-scene"
import { UseEffectLegend, UseEffectScene } from "./useeffect-scene"
import { zoneFocusBox } from "./stage/stage"

export type SceneEntry = {
  world: { width: number; height: number }
  legend?: ReactNode
  Scene: ComponentType<{ scene: unknown; previous?: unknown }>
  /** The part of the world a Step is about, framed on small screens. */
  focus: (scene: unknown) => Box | undefined
}

function entry<S>(config: {
  world: SceneEntry["world"]
  Scene: ComponentType<{ scene: S; previous?: S }>
  legend?: ReactNode
  focus?: (scene: S) => Box | undefined
}): SceneEntry {
  return {
    world: config.world,
    legend: config.legend,
    Scene: config.Scene as SceneEntry["Scene"],
    focus: (scene) => config.focus?.(scene as S),
  }
}

/** Draws each playable Lesson's Stage, keyed by Lesson slug. */
export const SCENES: Record<string, SceneEntry> = {
  "how-a-render-works": entry<RenderSceneData>({
    world: RENDER_WORLD,
    Scene: RenderScene,
    legend: <RenderLegend />,
    focus: (scene) => {
      if (!scene.focus) {
        return undefined
      }
      return zoneFocusBox(RENDER_ZONES[scene.focus])
    },
  }),
  "jsx-to-elements": entry<JsxSceneData>({
    world: JSX_WORLD,
    Scene: JsxScene,
    legend: <JsxLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(JSX_ZONES[scene.focus]) : undefined),
  }),
  "components-vs-elements": entry<CveSceneData>({
    world: CVE_WORLD,
    Scene: ComponentsScene,
    legend: <ComponentsLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(CVE_ZONES[scene.focus]) : undefined),
  }),
  "keys-and-lists": entry<KeysSceneData>({
    world: KEYS_WORLD,
    Scene: KeysScene,
    legend: <KeysLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(KEYS_ZONES[scene.focus]) : undefined),
  }),
  "pure-components-and-strictmode": entry<PureSceneData>({
    world: PURE_WORLD,
    Scene: PureScene,
    legend: <PureLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(PURE_ZONES[scene.focus]) : undefined),
  }),
  "your-ui-as-a-tree": entry<UiTreeSceneData>({
    world: UI_TREE_WORLD,
    Scene: UiTreeScene,
    legend: <UiTreeLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(UI_TREE_ZONES[scene.focus]) : undefined),
  }),
  "state-is-a-hooks-memory": entry<MemorySceneData>({
    world: MEMORY_WORLD,
    Scene: MemoryScene,
    legend: <MemoryLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(MEMORY_ZONES[scene.focus]) : undefined),
  }),
  "why-a-component-re-renders": entry<ReRenderSceneData>({
    world: RERENDER_WORLD,
    Scene: ReRenderScene,
    legend: <ReRenderLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(RERENDER_ZONES[scene.focus]) : undefined),
  }),
  "state-as-a-snapshot": entry<SnapshotSceneData>({
    world: SNAPSHOT_WORLD,
    Scene: SnapshotScene,
    legend: <SnapshotLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(SNAPSHOT_ZONES[scene.focus]) : undefined),
  }),
  "immutable-updates": entry<ImmutableSceneData>({
    world: IMMUTABLE_WORLD,
    Scene: ImmutableScene,
    legend: <ImmutableLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(IMMUTABLE_ZONES[scene.focus]) : undefined),
  }),
  "setstate-and-batching": entry<BatchSceneData>({
    world: BATCH_WORLD,
    Scene: BatchingScene,
    legend: <BatchingLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(BATCH_ZONES[scene.focus]) : undefined),
  }),
  "preserving-and-resetting-state": entry<PreserveSceneData>({
    world: PRESERVE_WORLD,
    Scene: PreserveScene,
    legend: <PreserveLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(PRESERVE_ZONES[scene.focus]) : undefined),
  }),
  context: entry<ContextSceneData>({
    world: CONTEXT_WORLD,
    Scene: ContextScene,
    legend: <ContextLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(CONTEXT_ZONES[scene.focus]) : undefined),
  }),
  refs: entry<RefsSceneData>({
    world: REFS_WORLD,
    Scene: RefsScene,
    legend: <RefsLegend />,
    focus: (scene) => (scene.focus ? zoneFocusBox(REFS_ZONES[scene.focus]) : undefined),
  }),
  "useeffect-timing": entry<UseEffectSceneData>({
    world: USEEFFECT_WORLD,
    Scene: UseEffectScene,
    legend: <UseEffectLegend />,
    focus: (scene) =>
      scene.focus ? zoneFocusBox(USEEFFECT_ZONES[scene.focus]) : undefined,
  }),
}
