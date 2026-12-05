import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type BatchScene } from "./scene"

const code = `import { useState } from "react";

function ProductRow({ name, start }) {
  const [likes, setLikes] = useState(start);

  function handleLike() {
    setLikes(likes + 1);
    setLikes(likes + 1);
  }

  return (
    <li>
      <span>{name}</span>
      <button onClick={handleLike}>♥ {likes}</button>
    </li>
  );
}`

type StepInput = Omit<Step<BatchScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "A handler that likes twice",
    label: "Handler",
    kind: "concept",
    body: [
      "The Lamp row is back, with a twist: its click handler calls `setLikes(likes + 1)` **twice**.",
      "You might expect the button to jump from 3 to 5, and React to render twice. Neither happens. Follow the clicks to see why.",
    ],
    changes: [{ sign: "+", text: "handleLike: two setLikes calls" }],
    highlight: [6, 7, 8, 9],
    renderTag: "render #1",
    scene: {
      packets: [],
      handler: { form: "value", enters: true },
      queue: { status: "empty", base: 3 },
      component: { likes: 3, renders: 1 },
      dom: { likes: 3 },
      focus: "handler",
    },
  },
  {
    title: "setState only queues an update",
    label: "Queue",
    kind: "under-the-hood",
    body: [
      "Click. The handler runs top to bottom, and each `setLikes` call drops an update into the row's **Update queue**. Nothing renders yet.",
      "Inside the handler `likes` is still 3, so `likes + 1` is 4 both times. Both updates say the same thing: set likes to 4.",
    ],
    changes: [
      { sign: "+", text: "queue: set likes to 4" },
      { sign: "+", text: "queue: set likes to 4" },
      { sign: "=", text: "renders: still 1" },
    ],
    highlight: [7, 8],
    renderTag: "render #1",
    scene: {
      packets: ["set1", "set2"],
      click: true,
      handler: { form: "value" },
      queue: { status: "pending", base: 3 },
      component: { likes: 3, renders: 1 },
      dom: { likes: 3 },
      focus: "queue",
    },
  },
  {
    title: "One render for the whole queue",
    label: "Render",
    kind: "under-the-hood",
    body: [
      "Once the handler returns, React renders the row **once**. While it runs, `useState` works through the queue in order: 3 → 4, then 4 → 4.",
      "Two updates, one render. That grouping is called **batching**, and it's why many state changes in one event don't cost many renders.",
    ],
    changes: [
      { sign: "~", text: "likes: 3 → 4" },
      { sign: "~", text: "renders: 1 → 2" },
    ],
    highlight: [4],
    renderTag: "render #2",
    scene: {
      packets: ["render"],
      handler: { form: "value" },
      queue: { status: "processed", base: 3 },
      component: { likes: 4, renders: 2 },
      dom: { likes: 3 },
      focus: "component",
    },
  },
  {
    title: "One commit to the page",
    label: "Commit",
    kind: "under-the-hood",
    body: [
      "The render produced one new tree, so React commits once. The button now reads ♥ 4.",
      "Two `setLikes` calls, one render, one DOM update.",
    ],
    changes: [{ sign: "~", text: "button: ♥ 3 → ♥ 4" }],
    highlight: [14],
    renderTag: "render #2",
    scene: {
      packets: ["commit"],
      handler: { form: "value" },
      queue: { status: "processed", base: 3 },
      component: { likes: 4, renders: 2 },
      dom: { likes: 4 },
      focus: "dom",
    },
  },
  {
    title: "Why it's 4, not 5",
    label: "Stale value",
    kind: "gotcha",
    body: [
      "Both updates captured `likes` from the same render, where it was 3. Applying \"set to 4\" twice gives 4.",
      "This bites any time you update state from its own current value more than once per event: counters, toggles, lists you append to.",
    ],
    changes: [{ sign: "=", text: "both updates read likes = 3" }],
    highlight: [7, 8],
    renderTag: "render #2",
    scene: {
      packets: [],
      handler: { form: "value" },
      queue: { status: "processed", base: 3, mark: true },
      component: { likes: 4, renders: 2 },
      dom: { likes: 4 },
      focus: "queue",
    },
  },
  {
    title: "Pass an updater function",
    label: "Updater",
    kind: "gotcha",
    body: [
      "Write `setLikes((l) => l + 1)` instead. Now the queue holds functions, not values.",
      "React calls each one with the result of the one before: 4 → 5, then 5 → 6. Still one render, and now both likes count.",
    ],
    goodToKnow:
      "The updater form matters when you update the same state more than once before the next render. For a single update, passing the value usually works just as well.",
    changes: [
      { sign: "~", text: "queue: (l) => l + 1, twice" },
      { sign: "~", text: "likes: 4 → 6, one render" },
    ],
    highlight: [7, 8],
    renderTag: "render #3",
    scene: {
      packets: ["set1", "set2", "render", "commit"],
      click: true,
      handler: { form: "updater" },
      queue: { status: "processed", base: 4 },
      component: { likes: 6, renders: 3 },
      dom: { likes: 6 },
      focus: "queue",
    },
  },
  {
    title: "Batching works everywhere",
    label: "Everywhere",
    kind: "concept",
    body: [
      "Move the calls into a `setTimeout`, a promise, or a fetch callback. Since React 18 they still batch into one render.",
      "Older versions only batched inside React's own event handlers, so code in timeouts rendered once per `setState`.",
    ],
    changes: [
      { sign: "~", text: "calls run in setTimeout" },
      { sign: "=", text: "still one render: likes 6 → 8" },
    ],
    highlight: [6, 7, 8, 9],
    renderTag: "render #4",
    scene: {
      packets: ["set1", "set2", "render", "commit"],
      click: true,
      handler: { form: "timeout" },
      queue: { status: "processed", base: 6 },
      component: { likes: 8, renders: 4 },
      dom: { likes: 8 },
      focus: "handler",
    },
  },
  {
    title: "Queue, then render once",
    label: "Recap",
    kind: "concept",
    body: [
      "`setState` doesn't render. It **queues an update**.",
      "When the event is done, React renders once, working through the queue in order, then commits once.",
      "Updates built from a captured value repeat that value. Updater functions build on each other.",
    ],
    highlight: [],
    renderTag: "render #5",
    scene: {
      packets: ["set1", "set2", "render", "commit"],
      click: true,
      handler: { form: "updater" },
      queue: { status: "processed", base: 8 },
      component: { likes: 10, renders: 5 },
      dom: { likes: 10 },
      recap: true,
    },
  },
]

export const setStateAndBatching: Lesson<BatchScene> = {
  slug: "setstate-and-batching",
  title: "setState and batching",
  subtitle:
    "Watch two setState calls land in a queue and come out as one render, and learn when the updater form matters.",
  minutes: 5,
  codeFile: "ProductRow.jsx",
  code,
  sources: [
    { title: "Queueing a Series of State Updates", url: "https://react.dev/learn/queueing-a-series-of-state-updates" },
    { title: "State as a Snapshot", url: "https://react.dev/learn/state-as-a-snapshot" },
    { title: "useState", url: "https://react.dev/reference/react/useState" },
    { title: "React v18.0", url: "https://react.dev/blog/2022/03/29/react-v18" },
    { title: "flushSync", url: "https://react.dev/reference/react-dom/flushSync" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
