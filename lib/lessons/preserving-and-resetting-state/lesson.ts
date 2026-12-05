import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type PreserveScene, type Slot } from "./scene"

const code = `import { useState } from "react";

export default function Scoreboard() {
  const [isPlayerA, setIsPlayerA] = useState(true);
  return (
    <div>
      {isPlayerA ? (
        <Counter person="Taylor" />
      ) : (
        <Counter person="Sarah" />
      )}
      <button onClick={() => setIsPlayerA(!isPlayerA)}>
        Next player
      </button>
    </div>
  );
}

function Counter({ person }) {
  const [score, setScore] = useState(0);
  return (
    <button onClick={() => setScore(score + 1)}>
      {person}: {score}
    </button>
  );
}

// Other ways to write what is inside {...} above:

// Two positions
{isPlayerA && <Counter person="Taylor" />}
{!isPlayerA && <Counter person="Sarah" />}

// Two types
{isPlayerA ? <Counter person="Taylor" /> : <p>Break</p>}

// Two keys
{isPlayerA ? (
  <Counter key="Taylor" person="Taylor" />
) : (
  <Counter key="Sarah" person="Sarah" />
)}

// A definition nested inside Scoreboard
function Scoreboard() {
  // ...
  function Counter({ person }) { /* same body */ }
}`

type StepInput = Omit<Step<PreserveScene>, "motionMs">

const counter = (
  person: string,
  score: number,
  extra: { key?: string; definition?: number } = {}
): Slot => ({ type: "Counter", person, score, ...extra })
const hole: Slot = { type: "false" }

const steps: StepInput[] = [
  {
    title: "React holds the state",
    label: "Position",
    kind: "concept",
    body: [
      "It is natural to think state lives inside a component. It is actually **held by React**.",
      "React matches each piece of state to a component by its **position** in the UI tree: here, the first child of the `div` inside `Scoreboard`.",
    ],
    changes: [{ sign: "+", text: "score 0, held for the div's first child" }],
    highlight: [6, 8, 20],
    renderTag: "render #1",
    scene: {
      enters: true,
      packets: [],
      pane: {
        title: "an address",
        rows: [
          { text: "Scoreboard" },
          { text: "→ div" },
          { text: "→ first child", note: "score 0" },
        ],
      },
      slots: [counter("Taylor", 0)],
    },
  },
  {
    title: "Taylor scores",
    label: "Score",
    kind: "concept",
    body: [
      "Taylor's button is clicked three times. Each click sets `score`, and React renders `Counter` again.",
      "React keeps that value for as long as it renders a `Counter` **at that position**.",
    ],
    changes: [{ sign: "~", text: "score: 0 → 3" }],
    highlight: [20, 22],
    renderTag: "after 3 clicks",
    scene: {
      click: "score",
      packets: ["setState", "commit"],
      pane: {
        title: "three clicks",
        rows: [{ text: "setScore(1)" }, { text: "setScore(2)" }, { text: "setScore(3)" }],
      },
      before: [counter("Taylor", 0)],
      slots: [counter("Taylor", 3)],
      focus: "tree",
    },
  },
  {
    title: "Sarah gets Taylor's score",
    label: "Preserve",
    kind: "gotcha",
    body: [
      "Next player swaps one `<Counter />` tag for another, yet Sarah starts at **3**.",
      "Both tags put a `Counter` in the **same position**. To React it is the same counter with a new `person` prop, so its state is **preserved**.",
    ],
    changes: [
      { sign: "~", text: "person: Taylor → Sarah" },
      { sign: "=", text: "score: still 3" },
    ],
    goodToKnow:
      "Position means position in the returned tree, not in your code. Two tags in separate `if` and `return` branches can still be the same position.",
    highlight: [7, 8, 9, 10, 11],
    renderTag: "next player",
    scene: {
      click: "next",
      packets: ["setState", "commit"],
      pane: {
        title: "same position?",
        rows: [
          { text: "before", note: "Counter" },
          { text: "after", note: "Counter" },
          { text: "state", note: "preserved" },
        ],
      },
      before: [counter("Taylor", 3)],
      slots: [counter("Sarah", 3)],
      focus: "tree",
    },
  },
  {
    title: "Two positions",
    label: "Slots",
    kind: "under-the-hood",
    body: [
      "Start over with two `&&` lines, and let Taylor score 3. Now the `div` has a position for each player, plus one for the button.",
      "While a condition is false, `false` sits in that position. Nothing is drawn, but the later children **don't move up**.",
    ],
    changes: [{ sign: "+", text: "an empty second position" }],
    highlight: [31, 32],
    renderTag: "new version",
    scene: {
      packets: [],
      pane: {
        title: "the div's children",
        rows: [
          { text: "first", note: "Taylor" },
          { text: "second", note: "false" },
          { text: "third", note: "button" },
        ],
      },
      slots: [counter("Taylor", 3), hole],
      focus: "tree",
    },
  },
  {
    title: "Removing destroys state",
    label: "Remove",
    kind: "concept",
    body: [
      "Next player empties the first position and fills the second. Sarah starts at **0**.",
      "When React removes a component, it **destroys its state**. Taylor's 3 is gone: switching back creates a new counter at 0.",
    ],
    changes: [
      { sign: "-", text: "first position: Counter and its 3" },
      { sign: "+", text: "second position: Counter at 0" },
    ],
    highlight: [31, 32],
    renderTag: "next player",
    scene: {
      click: "next",
      packets: ["setState", "commit"],
      pane: {
        title: "position by position",
        rows: [
          { text: "first", note: "Counter → false" },
          { text: "second", note: "false → Counter" },
        ],
      },
      before: [counter("Taylor", 3), hole],
      slots: [hole, counter("Sarah", 0)],
      focus: "tree",
    },
  },
  {
    title: "A different type resets",
    label: "Type",
    kind: "concept",
    body: [
      "Start over, with Taylor at 3. This version shows a `<p>` in place of the second player.",
      "The position is the same but the **type** there changed, so React removes `Counter` and destroys its state.",
    ],
    changes: [
      { sign: "-", text: "Counter, score 3" },
      { sign: "+", text: "p" },
    ],
    goodToKnow:
      "This takes the whole subtree with it. Swapping a `<section>` for a `<div>` resets every component inside, even if they look unchanged.",
    highlight: [35],
    renderTag: "next player",
    scene: {
      click: "next",
      packets: ["setState", "commit"],
      pane: {
        title: "same position, new type",
        rows: [
          { text: "before", note: "Counter" },
          { text: "after", note: "p" },
          { text: "state", note: "destroyed" },
        ],
      },
      before: [counter("Taylor", 3)],
      slots: [{ type: "p" }],
      focus: "tree",
    },
  },
  {
    title: "A key resets on purpose",
    label: "Key",
    kind: "concept",
    body: [
      "Keys are not just for lists. Give each tag its own `key` and React uses it **as part of the position**.",
      "Same place, same type, different key: these are two different counters. Taylor's 3 is destroyed and Sarah starts at **0**.",
    ],
    changes: [
      { sign: "-", text: 'key="Taylor", score 3' },
      { sign: "+", text: 'key="Sarah", score 0' },
    ],
    goodToKnow:
      "A key only identifies a child within its parent. It does not need to be unique across the app.",
    highlight: [38, 39, 40, 41, 42],
    renderTag: "next player",
    scene: {
      click: "next",
      packets: ["setState", "commit"],
      pane: {
        title: "same position, new key",
        rows: [
          { text: "before", note: "Taylor" },
          { text: "after", note: "Sarah" },
          { text: "state", note: "destroyed" },
        ],
      },
      before: [counter("Taylor", 3, { key: "Taylor" })],
      slots: [counter("Sarah", 0, { key: "Sarah" })],
      focus: "tree",
    },
  },
  {
    title: "Don't nest definitions",
    label: "Nested",
    kind: "gotcha",
    body: [
      "Define `Counter` inside `Scoreboard` and every render of `Scoreboard` creates a **new function**.",
      "It has the same name, but it is a different type. So any render of `Scoreboard` resets the score. Declare components at the **top level**.",
    ],
    changes: [
      { sign: "-", text: "the old Counter function's state" },
      { sign: "+", text: "a new Counter, score 0" },
    ],
    highlight: [45, 47],
    renderTag: "next player",
    scene: {
      click: "next",
      packets: ["setState", "commit"],
      pane: {
        title: "same name, new function",
        rows: [
          { text: "render #1", note: "Counter A" },
          { text: "render #2", note: "Counter B" },
          { text: "state", note: "destroyed" },
        ],
      },
      before: [counter("Taylor", 3, { definition: 1 })],
      slots: [counter("Sarah", 0, { definition: 2 })],
      focus: "tree",
    },
  },
  {
    title: "Keep or reset",
    label: "Recap",
    kind: "concept",
    body: [
      "React **preserves** state while the same component stays at the same position.",
      "It **destroys** state when that component is removed, or another type takes its place. A different `key` makes it a different component, which is how you reset on purpose.",
    ],
    highlight: [8, 10, 20],
    renderTag: "recap",
    scene: {
      packets: [],
      pane: {
        title: "state at one position",
        rows: [
          { text: "same type", note: "preserved" },
          { text: "removed", note: "destroyed" },
          { text: "new type", note: "destroyed" },
          { text: "new key", note: "destroyed" },
        ],
      },
      slots: [counter("Taylor", 0)],
    },
  },
]

export const preservingAndResettingState: Lesson<PreserveScene> = {
  slug: "preserving-and-resetting-state",
  title: "Preserving & resetting state",
  subtitle:
    "See how React matches state to a position in the UI tree, and what makes it keep that state or throw it away.",
  minutes: 5,
  codeFile: "Scoreboard.js",
  code,
  sources: [
    {
      title: "Preserving and Resetting State",
      url: "https://react.dev/learn/preserving-and-resetting-state",
    },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
