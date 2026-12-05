import { describe, expect, it } from "vitest"

import { context } from "@/lib/lessons/context/lesson"
import { readContext } from "@/lib/lessons/context/scene"
import { planScene } from "@/lib/lessons/how-a-render-works/scene"
import { compareKeys } from "@/lib/lessons/keys-and-lists/scene"
import { immutableUpdates } from "@/lib/lessons/immutable-updates/lesson"
import { MOTION_END } from "@/lib/lessons/plans"
import { preservingAndResettingState } from "@/lib/lessons/preserving-and-resetting-state/lesson"
import { scoresAfter } from "@/lib/lessons/preserving-and-resetting-state/scene"
import { runCalls } from "@/lib/lessons/pure-components-and-strictmode/scene"
import { refs } from "@/lib/lessons/refs/lesson"
import { planScene as planRefs } from "@/lib/lessons/refs/scene"
import { handlerLines, planScene as planSnapshot } from "@/lib/lessons/state-as-a-snapshot/scene"
import { matchByOrder } from "@/lib/lessons/state-is-a-hooks-memory/scene"
import { useEffectTiming } from "@/lib/lessons/useeffect-timing/lesson"
import { planScene as planUseEffect } from "@/lib/lessons/useeffect-timing/scene"
import { renderedBy } from "@/lib/lessons/why-a-component-re-renders/scene"
import { yourUiAsATree } from "@/lib/lessons/your-ui-as-a-tree/lesson"

import {
  COURSE,
  allEntries,
  findLesson,
  nextLesson,
  playableLessons,
  sourcesHeading,
} from "./course"

describe("course outline", () => {
  it("has unique Lesson slugs", () => {
    const slugs = allEntries().map((entry) => entry.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it("numbers Modules in order", () => {
    expect(COURSE.map((module) => module.number)).toEqual(COURSE.map((_, index) => index + 1))
  })

  it("names Modules 1–4 after react.dev's Learn chapters", () => {
    expect(COURSE.slice(0, 4).map((module) => module.title)).toEqual([
      "Describing the UI",
      "Adding Interactivity",
      "Managing State",
      "Escape Hatches",
    ])
  })

  it("gives every playable Lesson at least one titled https Source", () => {
    for (const lesson of playableLessons()) {
      expect(lesson.sources.length, lesson.slug).toBeGreaterThan(0)
      for (const source of lesson.sources) {
        expect(source.title.trim(), lesson.slug).not.toBe("")
        expect(new URL(source.url).protocol, source.url).toBe("https:")
      }
    }
  })

  it("highlights only lines that exist in each Lesson's code", () => {
    for (const lesson of playableLessons()) {
      const lineCount = lesson.code.split("\n").length
      for (const step of lesson.steps) {
        for (const line of step.highlight) {
          expect(line).toBeGreaterThanOrEqual(1)
          expect(line).toBeLessThanOrEqual(lineCount)
        }
      }
    }
  })

  it("holds each Step until its last animation has ended", () => {
    for (const lesson of playableLessons()) {
      const motionEnd = MOTION_END[lesson.slug]
      expect(motionEnd, `${lesson.slug} has no timeline in MOTION_END`).toBeDefined()
      for (const step of lesson.steps) {
        expect(step.motionMs).toBeGreaterThanOrEqual(motionEnd(step.scene))
      }
    }
  })
})

describe("nextLesson", () => {
  it("follows Course order across Modules and stops at the last playable Lesson", () => {
    expect(nextLesson("your-ui-as-a-tree")?.slug).toBe("state-is-a-hooks-memory")
    expect(nextLesson("context")?.slug).toBe("refs")
    expect(nextLesson("refs")?.slug).toBe("useeffect-timing")
    expect(nextLesson(playableLessons().at(-1)!.slug)).toBeUndefined()
  })
})

describe("sourcesHeading", () => {
  const onReactDev = { title: "Render and Commit", url: "https://react.dev/learn/render-and-commit" }
  const offReactDev = { title: "React", url: "https://github.com/facebook/react" }

  it("names react.dev when every Source is on it", () => {
    expect(sourcesHeading([onReactDev])).toBe("Read more on react.dev")
  })

  it("drops react.dev when any Source is elsewhere", () => {
    expect(sourcesHeading([onReactDev, offReactDev])).toBe("Read more")
  })
})

describe("How a render works", () => {
  const lesson = findLesson("how-a-render-works")!

  it("has seven Steps", () => {
    expect(lesson.steps).toHaveLength(7)
  })

  it("changes exactly one like count between the two renders", () => {
    const changesStep = lesson.steps.find((step) => step.label === "Changes")!
    const { tree } = changesStep.scene as { tree: { likes: number[]; previous: number[] } }
    const changed = tree.likes.filter((count, index) => count !== tree.previous[index])
    expect(changed).toHaveLength(1)
  })
})

describe("planScene", () => {
  const base = {
    component: { likes: [1], renders: 1 },
    tree: { mode: "single" as const, likes: [1] },
    dom: { likes: [1] },
  }

  it("sends Packets one after another", () => {
    const plan = planScene({ ...base, packets: ["setState", "render"] })
    const [first, second] = plan.packets
    expect(second.start).toBeGreaterThan(first.arrive)
  })

  it("starts a Zone changing when its Packet arrives", () => {
    const plan = planScene({ ...base, packets: ["render", "commit"] })
    expect(plan.zoneAt.tree).toBe(plan.packets[0].arrive)
    expect(plan.zoneAt.dom).toBe(plan.packets[1].arrive)
    expect(plan.end).toBeGreaterThan(plan.packets[1].arrive)
  })

  it("waits for a click before the setState Packet leaves", () => {
    const plan = planScene({ ...base, packets: ["setState"], dom: { likes: [1], click: 0 } })
    expect(plan.packets[0].start).toBeGreaterThan(plan.clickAt!)
  })
})

describe("Keys & lists", () => {
  it("is playable as the third Lesson of Describing the UI", () => {
    expect(COURSE[0].lessons[2].lesson?.slug).toBe("keys-and-lists")
  })

  const verdicts = (kind: Parameters<typeof compareKeys>[0]) =>
    compareKeys(kind).map((row) => row.verdict)

  it("keeps an id key on the same item when one is inserted at the top", () => {
    expect(verdicts("id")).toEqual(["new", "same", "same", "same"])
  })

  it("moves index keys onto other items when one is inserted at the top", () => {
    expect(verdicts("index")).toEqual(["other", "other", "other", "new"])
  })

  it("never repeats a random key", () => {
    expect(verdicts("random")).toEqual(["new", "new", "new", "new"])
  })
})

describe("Pure components & StrictMode", () => {
  it("is playable as the fourth Lesson of Describing the UI", () => {
    expect(COURSE[0].lessons[3].lesson?.slug).toBe("pure-components-and-strictmode")
  })

  const shown = (...args: Parameters<typeof runCalls>) =>
    runCalls(...args)
      .filter((call) => !call.extra)
      .map((call) => call.number)

  it("shows 1, 2, 3 from the impure component when each is called once", () => {
    expect(shown("impure", false)).toEqual([1, 2, 3])
  })

  it("shows 2, 4, 6 from the impure component when each is called twice", () => {
    expect(shown("impure", true)).toEqual([2, 4, 6])
  })

  it("shows the same numbers from the pure component either way", () => {
    expect(shown("pure", true)).toEqual(shown("pure", false))
    expect(runCalls("pure", true)).toHaveLength(6)
  })
})

describe("Your UI as a tree", () => {
  it("is playable as the fifth Lesson of Describing the UI", () => {
    expect(COURSE[0].lessons[4].lesson?.slug).toBe("your-ui-as-a-tree")
  })

  it("builds the tree exactly on the Steps where it changes", () => {
    const scenes = yourUiAsATree.steps.map((step) => step.scene)
    scenes.forEach((scene, index) => {
      expect(Boolean(scene.builds), `Step ${index + 1}`).toBe(scene.tree !== scenes[index - 1]?.tree)
    })
  })
})

describe("State is a hook's memory", () => {
  it("is playable as the first Lesson of Adding Interactivity", () => {
    expect(COURSE[1].lessons[0].lesson?.slug).toBe("state-is-a-hooks-memory")
  })

  const kept = ['"M"', "0"]

  it("hands each call its own value when the order holds", () => {
    expect(matchByOrder(kept, ["size", "index"])).toEqual({ size: '"M"', index: "0" })
  })

  it("shifts the values onto other calls when one is skipped", () => {
    expect(matchByOrder(kept, ["index"])).toEqual({ index: '"M"' })
  })
})

describe("Why a component re-renders", () => {
  it("is playable as the third Lesson of Adding Interactivity", () => {
    expect(COURSE[1].lessons[2].lesson?.slug).toBe("why-a-component-re-renders")
  })

  it("renders the updated component and everything it renders, in walk order", () => {
    expect(renderedBy("Gallery")).toEqual(["Gallery", "Photo", "Caption"])
  })

  it("renders every component when the root renders", () => {
    expect(renderedBy("App")).toEqual(["App", "Header", "Gallery", "Photo", "Caption"])
  })
})

describe("State as a snapshot", () => {
  it("is playable as the fourth Lesson of Adding Interactivity", () => {
    expect(COURSE[1].lessons[3].lesson?.slug).toBe("state-as-a-snapshot")
  })

  it("puts the render's own value everywhere its handler reads state", () => {
    expect(handlerLines(false, 0)).toEqual(["setCount(0 + 1);", "alert(0);"])
    expect(handlerLines(true, 1)).toEqual([
      "setCount(1 + 1);",
      "setTimeout(() => {",
      "  alert(1);",
      "}, 3000);",
    ])
  })

  it("fires a delayed alert only after the next render is on the page", () => {
    const plan = planSnapshot({
      component: "DelayedCounter",
      packets: ["render", "commit"],
      state: { value: 1 },
      renders: [{ number: 1, count: 0 }, { number: 2, count: 1 }],
      dom: { count: 1, alert: 0, timer: "fired" },
    })
    expect(plan.alertAt).toBeGreaterThan(plan.domAt)
  })
})

describe("Immutable updates", () => {
  const scenes = immutableUpdates.steps.map((step) => step.scene)

  it("is playable as the last Lesson of Adding Interactivity", () => {
    expect(COURSE[1].lessons.at(-1)?.lesson?.slug).toBe("immutable-updates")
  })

  it("renders after a set only when the next value is a different object", () => {
    for (const scene of scenes.filter((scene) => scene.compared)) {
      const { current, next } = scene.compared!
      expect(scene.packets).toEqual(
        current === next ? ["setState"] : ["setState", "render", "commit"]
      )
      expect(scene.state).toBe(next)
    }
  })

  it("says what each new run of the page held before its click", () => {
    scenes.forEach((scene, index) => {
      const startsOver = index > 0 && scene.page !== scenes[index - 1].page
      expect(Boolean(scene.start), `Step ${index + 1}`).toBe(startsOver)
    })
  })

  it("points every nested field at an object on the Stage", () => {
    for (const scene of scenes) {
      const ids = scene.objects.map((object) => object.id)
      for (const field of scene.objects.flatMap((object) => object.fields)) {
        if (field.pointsTo) expect(ids).toContain(field.pointsTo)
      }
    }
  })
})

describe("Preserving & resetting state", () => {
  it("is playable as the first Lesson of Managing State", () => {
    expect(COURSE[2].lessons[0].lesson?.slug).toBe("preserving-and-resetting-state")
  })

  it("keeps or resets each score by position, type and key", () => {
    const switches = preservingAndResettingState.steps.filter(
      (step) => step.scene.click === "next"
    )
    for (const { label, scene } of switches) {
      const scores = scene.slots.map((slot) => (slot.type === "Counter" ? slot.score : undefined))
      expect(scores, label).toEqual(scoresAfter(scene.before!, scene.slots))
    }
  })
})

describe("Refs", () => {
  it("is playable as the first Lesson of Escape Hatches", () => {
    expect(COURSE[3].lessons[0].lesson?.slug).toBe("refs")
  })

  it("attaches the DOM node only after the commit", () => {
    const step = refs.steps.find((step) => step.scene.packets.includes("attach"))!
    const plan = planRefs(step.scene)
    const commit = plan.packets.find((packet) => packet.kind === "commit")!
    const attach = plan.packets.find((packet) => packet.kind === "attach")!
    expect(attach.start).toBeGreaterThan(commit.arrive)
  })

  it("queues no render when a click only changes refs", () => {
    const clicks = refs.steps.filter((step) => step.scene.click)
    expect(clicks.length).toBeGreaterThan(0)
    for (const { label, scene } of clicks) {
      expect(scene.packets, label).toEqual([])
    }
  })
})

describe("useEffect timing", () => {
  it("is playable as the second Lesson of Escape Hatches", () => {
    expect(COURSE[3].lessons[1].lesson?.slug).toBe("useeffect-timing")
  })

  it("leaves the Effect until after the commit is painted", () => {
    const scene = useEffectTiming.steps[0].scene
    const plan = planUseEffect({
      ...scene,
      enters: false,
      packets: ["commit", "paint", "effect"],
    })
    const commit = plan.packets.find((packet) => packet.kind === "commit")!
    const paint = plan.packets.find((packet) => packet.kind === "paint")!
    const effect = plan.packets.find((packet) => packet.kind === "effect")!
    expect(paint.start).toBeGreaterThan(commit.arrive)
    expect(effect.start).toBeGreaterThan(paint.arrive)
  })

  it("skips the Effect when a render leaves every dependency unchanged", () => {
    const step = useEffectTiming.steps.find((step) => step.scene.effect.skipped)!
    expect(step.scene.packets).not.toContain("effect")
  })

  it("cleans up before the next setup", () => {
    const step = useEffectTiming.steps.find((step) => step.scene.effect.log?.length === 3)!
    expect(step.scene.effect.log!.map((entry) => entry.kind)).toEqual([
      "connect",
      "disconnect",
      "connect",
    ])
  })
})

describe("Context", () => {
  it("is playable after Preserving & resetting state", () => {
    expect(nextLesson("preserving-and-resetting-state")?.slug).toBe("context")
  })

  it("reads the closest provider above, or the default", () => {
    const provided = { ThemeContext: "dark" }
    expect(readContext("Title", provided, "light")).toBe("dark")
    expect(readContext("ThemeContext", provided, "light")).toBe("light")
    expect(readContext("ThemeProvider", provided, "light")).toBe("light")
  })

  it("shows Title reading the value the provider holds", () => {
    for (const { label, scene } of context.steps) {
      const { ThemeContext, Title } = scene.tree.badges ?? {}
      if (Title) {
        expect(Title, label).toBe(`reads ${ThemeContext}`)
      }
    }
  })
})
