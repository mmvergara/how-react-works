import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type RenderScene } from "./scene"

const code = `import { useState } from "react";

export function ProductList({ products }) {
  const [likes, setLikes] = useState([3, 8, 5]);

  function like(i) {
    setLikes(likes.map((n, j) => (j === i ? n + 1 : n)));
  }

  return (
    <ul>
      {products.map((p, i) => (
        <li key={p.id}>
          <span>{p.name}</span>
          <button onClick={() => like(i)}>
            ♥ <span>{likes[i]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}`

const FIRST = [3, 8, 5]
const NEXT = [3, 9, 5]

type StepInput = Omit<Step<RenderScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "A component is a function",
    label: "Function",
    kind: "concept",
    body: [
      "`ProductList` is a plain JavaScript function. It takes **props** and returns a description of what should be on screen.",
      "Nothing has happened yet. Until React calls it, there is no state, no elements and nothing in the browser.",
    ],
    changes: [{ sign: "+", text: "ProductList, not called yet" }],
    highlight: [3, 22],
    scene: {
      packets: [],
      component: { likes: null, renders: 0, enters: true },
      tree: { mode: "empty" },
      dom: { likes: null },
      focus: "component",
    },
  },
  {
    title: "JSX becomes an Element tree",
    label: "Render",
    kind: "under-the-hood",
    body: [
      "React calls `ProductList()`. That call is the **render**. `useState` hands back the starting value, `[3, 8, 5]`.",
      'The JSX it returns compiles to plain function calls like `jsx("li", { children })`. Each one returns a small object: `{ type: "li", props }`.',
      "Together those objects form the **Element tree**. It only describes the UI: nothing on the page has changed.",
    ],
    goodToKnow:
      "This tree of plain objects is what people call the virtual DOM. It's cheap to create, so React builds a fresh one on every render.",
    changes: [
      { sign: "+", text: "likes = [3, 8, 5]" },
      { sign: "+", text: "13 elements created" },
    ],
    highlight: [4, 11, 13, 14, 15, 16, 17, 18, 20],
    renderTag: "render #1",
    scene: {
      packets: ["render"],
      component: { likes: FIRST, renders: 1 },
      tree: { mode: "single", likes: FIRST, enters: true },
      dom: { likes: null },
      focus: "tree",
    },
  },
  {
    title: "The first render commits to the Real DOM",
    label: "Commit",
    kind: "concept",
    body: [
      "While rendering this first time, React also creates a real DOM node for each element. The nodes aren't on the page yet.",
      "Now React **commits**: it uses `appendChild()` to put the nodes it created on screen.",
      "This is the first moment the browser has anything to show. Render prepares what the UI should be. Commit is where the page actually changes.",
    ],
    changes: [{ sign: "+", text: "13 DOM nodes appended to the page" }],
    highlight: [11, 13, 14, 15, 16, 17, 18, 20],
    renderTag: "render #1",
    scene: {
      packets: ["commit"],
      component: { likes: FIRST, renders: 1 },
      tree: { mode: "single", likes: FIRST },
      dom: { likes: FIRST, enters: true },
      focus: "dom",
    },
  },
  {
    title: "A click calls setState",
    label: "setState",
    kind: "concept",
    body: [
      "You like the **Desk**. Its `onClick` calls `like(1)`, which calls `setLikes` with a new array.",
      "`setLikes` doesn't touch the page. It stores the new state and asks React to **re-render** `ProductList`.",
      "React calls the function again. With `likes` now `[3, 9, 5]`, it returns a brand-new Element tree.",
    ],
    changes: [
      { sign: "~", text: "likes: [3, 8, 5] → [3, 9, 5]" },
      { sign: "+", text: "new Element tree (render #2)" },
    ],
    highlight: [6, 7, 8, 15],
    renderTag: "render #2",
    scene: {
      packets: ["setState", "render"],
      component: { likes: NEXT, renders: 2 },
      tree: { mode: "split", previous: FIRST, likes: NEXT, enters: true },
      dom: { likes: FIRST, click: 1 },
      focus: "component",
    },
  },
  {
    title: "React works out what changed",
    label: "Changes",
    kind: "under-the-hood",
    body: [
      "This is still the render. On a re-render, React also calculates what changed since the previous render.",
      "From render #1 to render #2, one piece of text on the page has to differ: the Desk's count, which went from `8` to `9`.",
      "React doesn't do anything with that yet. The page is changed in the next phase, the commit.",
    ],
    changes: [
      { sign: "~", text: "to change: Desk count 8 → 9" },
      { sign: "=", text: "page still shows 8" },
    ],
    highlight: [16],
    renderTag: "render #2",
    scene: {
      packets: ["compare"],
      component: { likes: NEXT, renders: 2 },
      tree: { mode: "split", previous: FIRST, likes: NEXT, showChanges: true },
      dom: { likes: FIRST },
      focus: "tree",
    },
  },
  {
    title: "Commit changes only what differs",
    label: "Patch",
    kind: "concept",
    body: [
      "Now React commits. It applies the minimal operations calculated during the render: here, setting the text of the Desk's count from `8` to `9`.",
      "The whole component re-rendered, yet React only changes the DOM nodes that differ between the two renders.",
    ],
    changes: [
      { sign: "~", text: "DOM text: 8 → 9" },
      { sign: "=", text: "other DOM nodes untouched" },
    ],
    highlight: [16],
    renderTag: "render #2",
    scene: {
      packets: ["commit"],
      component: { likes: NEXT, renders: 2 },
      tree: { mode: "split", previous: FIRST, likes: NEXT, showChanges: true },
      dom: { likes: NEXT, patch: 1 },
      focus: "dom",
    },
  },
  {
    title: "Trigger, render, commit",
    label: "Recap",
    kind: "concept",
    body: [
      "Every update in React follows the same three beats.",
      "**Trigger**: something calls `setState`, or the app starts.",
      "**Render**: React calls your components, which return a new Element tree. On a re-render, React also works out what changed.",
      "**Commit**: React changes the DOM to match. After the first render, it only touches what differs.",
    ],
    highlight: [],
    renderTag: "render #2",
    scene: {
      packets: [],
      component: { likes: NEXT, renders: 2 },
      tree: { mode: "single", likes: NEXT },
      dom: { likes: NEXT },
      recap: true,
    },
  },
]

export const howARenderWorks: Lesson<RenderScene> = {
  slug: "how-a-render-works",
  title: "How a render works",
  subtitle:
    "Follow one component from function call to pixels, then watch a click update a single DOM node.",
  minutes: 6,
  codeFile: "ProductList.jsx",
  code,
  sources: [
    { title: "Render and Commit", url: "https://react.dev/learn/render-and-commit" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
