import { componentsVsElements } from "@/lib/lessons/components-vs-elements/lesson"
import { context } from "@/lib/lessons/context/lesson"
import { howARenderWorks } from "@/lib/lessons/how-a-render-works/lesson"
import { immutableUpdates } from "@/lib/lessons/immutable-updates/lesson"
import { jsxToElements } from "@/lib/lessons/jsx-to-elements/lesson"
import { keysAndLists } from "@/lib/lessons/keys-and-lists/lesson"
import { preservingAndResettingState } from "@/lib/lessons/preserving-and-resetting-state/lesson"
import { pureComponentsAndStrictMode } from "@/lib/lessons/pure-components-and-strictmode/lesson"
import { refs } from "@/lib/lessons/refs/lesson"
import { setStateAndBatching } from "@/lib/lessons/setstate-and-batching/lesson"
import { stateAsASnapshot } from "@/lib/lessons/state-as-a-snapshot/lesson"
import { stateIsAHooksMemory } from "@/lib/lessons/state-is-a-hooks-memory/lesson"
import { useEffectTiming } from "@/lib/lessons/useeffect-timing/lesson"
import { whyAComponentReRenders } from "@/lib/lessons/why-a-component-re-renders/lesson"
import { yourUiAsATree } from "@/lib/lessons/your-ui-as-a-tree/lesson"

import type { Lesson, LessonEntry, Module, Source } from "./types"

export const COURSE: Module[] = [
  {
    number: 1,
    title: "Describing the UI",
    lessons: [
      {
        slug: jsxToElements.slug,
        title: jsxToElements.title,
        summary: "What the compiler hands React",
        lesson: jsxToElements,
      },
      {
        slug: componentsVsElements.slug,
        title: componentsVsElements.title,
        summary: "The recipe and the dish",
        lesson: componentsVsElements,
      },
      {
        slug: keysAndLists.slug,
        title: keysAndLists.title,
        summary: "Telling items apart",
        lesson: keysAndLists,
      },
      {
        slug: pureComponentsAndStrictMode.slug,
        title: pureComponentsAndStrictMode.title,
        summary: "Same inputs, same output",
        lesson: pureComponentsAndStrictMode,
      },
      {
        slug: yourUiAsATree.slug,
        title: yourUiAsATree.title,
        summary: "Who renders whom",
        lesson: yourUiAsATree,
      },
    ],
  },
  {
    number: 2,
    title: "Adding Interactivity",
    lessons: [
      {
        slug: stateIsAHooksMemory.slug,
        title: stateIsAHooksMemory.title,
        summary: "A list, in call order",
        lesson: stateIsAHooksMemory,
      },
      {
        slug: howARenderWorks.slug,
        title: howARenderWorks.title,
        summary: "From function call to pixels",
        lesson: howARenderWorks,
      },
      {
        slug: whyAComponentReRenders.slug,
        title: whyAComponentReRenders.title,
        summary: "Own state or a parent",
        lesson: whyAComponentReRenders,
      },
      {
        slug: stateAsASnapshot.slug,
        title: stateAsASnapshot.title,
        summary: "Fixed for each render",
        lesson: stateAsASnapshot,
      },
      {
        slug: setStateAndBatching.slug,
        title: setStateAndBatching.title,
        summary: "Many updates, one render",
        lesson: setStateAndBatching,
      },
      {
        slug: immutableUpdates.slug,
        title: immutableUpdates.title,
        summary: "Replace, don't mutate",
        lesson: immutableUpdates,
      },
    ],
  },
  {
    number: 3,
    title: "Managing State",
    lessons: [
      {
        slug: preservingAndResettingState.slug,
        title: preservingAndResettingState.title,
        summary: "Matched by position and type",
        lesson: preservingAndResettingState,
      },
      {
        slug: context.slug,
        title: context.title,
        summary: "Passing values deep down",
        lesson: context,
      },
    ],
  },
  {
    number: 4,
    title: "Escape Hatches",
    lessons: [
      {
        slug: refs.slug,
        title: refs.title,
        summary: "Memory that skips renders",
        lesson: refs,
      },
      {
        slug: useEffectTiming.slug,
        title: useEffectTiming.title,
        summary: "After the paint",
        lesson: useEffectTiming,
      },
      { slug: "layout-effects", title: "Layout effects", summary: "Before the paint" },
    ],
  },
  {
    number: 5,
    title: "Performance",
    lessons: [
      { slug: "memoization", title: "Memoization", summary: "Skipping work on purpose" },
    ],
  },
  {
    number: 6,
    title: "Fiber",
    lessons: [
      { slug: "the-fiber-tree", title: "The Fiber tree", summary: "React's unit of work" },
      { slug: "render-vs-commit-phase", title: "Render vs commit phase", summary: "Interruptible, then atomic" },
      { slug: "scheduling", title: "Scheduling", summary: "Urgent work goes first" },
    ],
  },
  {
    number: 7,
    title: "Concurrent React",
    lessons: [
      { slug: "transitions", title: "Transitions", summary: "Updates that can wait" },
      { slug: "suspense", title: "Suspense", summary: "Showing something while waiting" },
    ],
  },
  {
    number: 8,
    title: "Server",
    lessons: [
      { slug: "server-components", title: "Server Components", summary: "Rendering before the browser" },
      { slug: "hydration", title: "Hydration", summary: "Bringing server HTML to life" },
    ],
  },
]

export type LessonLocation = {
  module: Module
  entry: LessonEntry
  /** 1-based position of the Lesson within its Module. */
  position: number
}

export function allEntries(): LessonEntry[] {
  return COURSE.flatMap((group) => group.lessons)
}

export function playableLessons(): Lesson[] {
  return allEntries().flatMap((entry) => (entry.lesson ? [entry.lesson] : []))
}

export function findLesson(slug: string): Lesson | undefined {
  return playableLessons().find((lesson) => lesson.slug === slug)
}

export function locateLesson(slug: string): LessonLocation | undefined {
  for (const group of COURSE) {
    const index = group.lessons.findIndex((entry) => entry.slug === slug)
    if (index !== -1) {
      return { module: group, entry: group.lessons[index], position: index + 1 }
    }
  }
  return undefined
}

/** The playable Lesson after this one in Course order, if there is one. */
export function nextLesson(slug: string): Lesson | undefined {
  const lessons = playableLessons()
  const index = lessons.findIndex((lesson) => lesson.slug === slug)
  return index === -1 ? undefined : lessons[index + 1]
}

export function sourcesHeading(sources: Source[]): string {
  const allReactDev = sources.every((source) => new URL(source.url).hostname === "react.dev")
  return allReactDev ? "Read more on react.dev" : "Read more"
}

export function formatModuleNumber(number: number): string {
  return String(number).padStart(2, "0")
}

export function stepHref(slug: string, step: number): string {
  return `/${slug}/${step}`
}
