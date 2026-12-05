import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type SnapshotScene } from "./scene"

const code = `import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
    alert(count);
  }

  return (
    <>
      <h1>{count}</h1>
      <button onClick={handleClick}>+1</button>
    </>
  );
}

function DelayedCounter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
    setTimeout(() => {
      alert(count);
    }, 3000);
  }

  return (
    <>
      <h1>{count}</h1>
      <button onClick={handleClick}>+1</button>
    </>
  );
}`

type StepInput = Omit<Step<SnapshotScene>, "motionMs">

const first = { number: 1, count: 0 }
const second = { number: 2, count: 1 }

const steps: StepInput[] = [
  {
    title: "Each render gets a snapshot",
    label: "Snapshot",
    kind: "concept",
    body: [
      "State lives in React, outside your function. When React calls `Counter`, `useState` hands that call the value for **this render**: here, `0`.",
      "Everything the call makes is worked out from that value: its variables, the JSX it returns and the event handler inside it. Together they're a **snapshot** of the UI.",
    ],
    changes: [
      { sign: "+", text: "render #1: count is 0" },
      { sign: "+", text: "page shows 0" },
    ],
    highlight: [4, 11, 12, 13, 14, 15, 16],
    renderTag: "render #1",
    scene: {
      enters: true,
      component: "Counter",
      packets: ["render", "commit"],
      state: { value: 0 },
      renders: [{ ...first, asWritten: true }],
      dom: { count: 0 },
      focus: "renders",
    },
  },
  {
    title: "The handler captures the value",
    label: "Captured",
    kind: "under-the-hood",
    body: [
      "`handleClick` was created during render #1, so the `count` it reads is render #1's `count`.",
      "You can picture it by replacing every `count` with `0`. That is the handler React connected to the button on screen.",
    ],
    changes: [
      { sign: "~", text: "setCount(count + 1) reads as setCount(0 + 1)" },
      { sign: "~", text: "alert(count) reads as alert(0)" },
    ],
    highlight: [6, 7, 8, 9, 14],
    renderTag: "render #1",
    scene: {
      component: "Counter",
      packets: [],
      state: { value: 0 },
      renders: [first],
      running: 1,
      dom: { count: 0 },
      focus: "renders",
    },
  },
  {
    title: "Setting state asks for a new render",
    label: "Set",
    kind: "under-the-hood",
    body: [
      "Click. `setCount(0 + 1)` tells React that `count` should be `1` **on the next render**, and asks for that render.",
      "It doesn't reach into the code that's running. In render #1, `count` is a constant that is still `0`.",
    ],
    changes: [
      { sign: "+", text: "next render: count 1" },
      { sign: "=", text: "render #1: count still 0" },
    ],
    highlight: [7],
    renderTag: "render #1, a click",
    scene: {
      component: "Counter",
      packets: ["setState"],
      click: true,
      state: { value: 0, next: 1 },
      renders: [first],
      running: 1,
      dom: { count: 0 },
      focus: "memory",
    },
  },
  {
    title: "The alert shows the old value",
    label: "alert",
    kind: "gotcha",
    body: [
      "The very next line is `alert(count)`. You just set the count, yet the alert says **0**.",
      "The handler belongs to render #1, where `count` is `0`. Putting the `alert` before or after `setCount` makes no difference.",
    ],
    changes: [{ sign: "=", text: "alert(count) shows 0" }],
    highlight: [7, 8],
    renderTag: "render #1, same click",
    scene: {
      component: "Counter",
      packets: [],
      state: { value: 0, next: 1 },
      renders: [first],
      running: 1,
      dom: { count: 0, alert: 0 },
      focus: "dom",
    },
  },
  {
    title: "The next render has its own values",
    label: "Next render",
    kind: "under-the-hood",
    body: [
      "React calls `Counter` again, and this time `useState` returns `1`. The call returns new JSX with a **new** `handleClick`.",
      "React updates the page to match and connects the new handler. Click now and it runs `setCount(1 + 1)`, then `alert(1)`.",
    ],
    changes: [
      { sign: "+", text: "render #2: count is 1" },
      { sign: "~", text: "page: 0 → 1" },
      { sign: "=", text: "render #1's count was never changed" },
    ],
    highlight: [4, 6, 13, 14],
    renderTag: "render #2",
    scene: {
      component: "Counter",
      packets: ["render", "commit"],
      state: { value: 1, from: 0 },
      renders: [first, second],
      dom: { count: 1, from: 0 },
      focus: "renders",
    },
  },
  {
    title: "What if the alert waits?",
    label: "Timer",
    kind: "gotcha",
    body: [
      "`DelayedCounter` waits three seconds before the alert, plenty of time for React to render again. Will it say `0` or `1`?",
      "Click. The handler of render #1 sets the count and starts a timer. The function given to the timer was created inside that handler.",
    ],
    changes: [
      { sign: "+", text: "next render: count 1" },
      { sign: "+", text: "a timer holds alert(count)" },
    ],
    highlight: [23, 24, 25, 26],
    renderTag: "render #1, a click",
    scene: {
      component: "DelayedCounter",
      packets: ["setState"],
      click: true,
      state: { value: 0, next: 1 },
      renders: [first],
      running: 1,
      dom: { count: 0, timer: "waiting" },
      focus: "renders",
    },
  },
  {
    title: "A delay doesn't make it newer",
    label: "Later",
    kind: "gotcha",
    body: [
      "React renders again and the page shows `1`. Then the timer fires, and the alert says **0**.",
      "The state React keeps has moved on, but the delayed code still belongs to render #1. A state value never changes within a render, even when the code reading it runs later.",
    ],
    changes: [
      { sign: "~", text: "page: 0 → 1" },
      { sign: "=", text: "the timer's alert shows 0" },
    ],
    highlight: [24, 25, 26],
    renderTag: "render #2, then the timer",
    scene: {
      component: "DelayedCounter",
      packets: ["render", "commit"],
      state: { value: 1, from: 0 },
      renders: [first, second],
      running: 1,
      dom: { count: 1, from: 0, alert: 0, timer: "fired" },
    },
  },
  {
    title: "One render, one set of values",
    label: "Recap",
    kind: "concept",
    body: [
      "React keeps state outside your component and gives each render a **snapshot** of it.",
      "The JSX and event handlers made in a render keep seeing that render's values, even in code that runs later.",
      "Setting state doesn't change the variable you have. It asks for a new render, which gets the new value.",
    ],
    highlight: [20, 23, 25],
    renderTag: "render #1 and render #2",
    scene: {
      component: "DelayedCounter",
      packets: [],
      state: { value: 1 },
      renders: [first, second],
      dom: { count: 1 },
      recap: true,
    },
  },
]

export const stateAsASnapshot: Lesson<SnapshotScene> = {
  slug: "state-as-a-snapshot",
  title: "State as a snapshot",
  subtitle:
    "See why setting state doesn't change the value you're holding, even in code that runs later.",
  minutes: 5,
  codeFile: "Counter.jsx",
  code,
  sources: [
    { title: "State as a Snapshot", url: "https://react.dev/learn/state-as-a-snapshot" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
