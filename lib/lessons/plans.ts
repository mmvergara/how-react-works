import { planScene as planContext, type ContextScene } from "./context/scene"
import { planScene as planCve, type CveScene } from "./components-vs-elements/scene"
import { planScene as planImmutable, type ImmutableScene } from "./immutable-updates/scene"
import { planScene as planJsx, type JsxScene } from "./jsx-to-elements/scene"
import { planScene as planKeys, type KeysScene } from "./keys-and-lists/scene"
import { planScene as planPreserve, type PreserveScene } from "./preserving-and-resetting-state/scene"
import { planScene as planPure, type PureScene } from "./pure-components-and-strictmode/scene"
import { planScene as planRefs, type RefsScene } from "./refs/scene"
import { planScene as planBatch, type BatchScene } from "./setstate-and-batching/scene"
import { planScene as planSnapshot, type SnapshotScene } from "./state-as-a-snapshot/scene"
import { planScene as planMemory, type MemoryScene } from "./state-is-a-hooks-memory/scene"
import { planScene as planUseEffect, type UseEffectScene } from "./useeffect-timing/scene"
import { planScene as planUiTree, type UiTreeScene } from "./your-ui-as-a-tree/scene"
import { planScene as planReRender, type ReRenderScene } from "./why-a-component-re-renders/scene"
import { planScene as planRender, type RenderScene } from "./how-a-render-works/scene"

/**
 * When each playable Lesson's Step finishes moving, keyed by Lesson slug.
 * Every playable Lesson must register here so its `motionMs` can be checked.
 */
export const MOTION_END: Record<string, (scene: unknown) => number> = {
  "how-a-render-works": (scene) => planRender(scene as RenderScene).end,
  "jsx-to-elements": (scene) => planJsx(scene as JsxScene).end,
  "components-vs-elements": (scene) => planCve(scene as CveScene).end,
  "keys-and-lists": (scene) => planKeys(scene as KeysScene).end,
  "pure-components-and-strictmode": (scene) => planPure(scene as PureScene).end,
  "your-ui-as-a-tree": (scene) => planUiTree(scene as UiTreeScene).end,
  "state-is-a-hooks-memory": (scene) => planMemory(scene as MemoryScene).end,
  "why-a-component-re-renders": (scene) => planReRender(scene as ReRenderScene).end,
  "state-as-a-snapshot": (scene) => planSnapshot(scene as SnapshotScene).end,
  "immutable-updates": (scene) => planImmutable(scene as ImmutableScene).end,
  "setstate-and-batching": (scene) => planBatch(scene as BatchScene).end,
  "preserving-and-resetting-state": (scene) => planPreserve(scene as PreserveScene).end,
  context: (scene) => planContext(scene as ContextScene).end,
  refs: (scene) => planRefs(scene as RefsScene).end,
  "useeffect-timing": (scene) => planUseEffect(scene as UseEffectScene).end,
}
