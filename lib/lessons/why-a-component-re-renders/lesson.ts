import type { Lesson, Step } from "@/lib/course/types"

import { planScene, renderedBy, type ReRenderScene } from "./scene"

const code = `// index.js
import { createRoot } from "react-dom/client";
import App from "./App.js";

const root = createRoot(document.getElementById("root"));
root.render(<App />);

// App.js
import { useState } from "react";

export default function App() {
  return (
    <>
      <Header />
      <Gallery />
    </>
  );
}

function Header() {
  return <h1>Sculptures</h1>;
}

function Gallery() {
  const [index, setIndex] = useState(0);
  return (
    <section>
      <button onClick={() => setIndex(index + 1)}>Next</button>
      <Photo number={index + 1} />
      <Caption />
    </section>
  );
}

function Photo({ number }) {
  return <p>Photo {number}</p>;
}

function Caption() {
  return <small>Press Next to see more</small>;
}`

type StepInput = Omit<Step<ReRenderScene>, "motionMs">

const everything = renderedBy("App")
const cascade = renderedBy("Gallery")
const outside = everything.filter((id) => !cascade.includes(id))

const steps: StepInput[] = [
  {
    title: "Two reasons to render",
    label: "Reasons",
    kind: "concept",
    body: [
      "**Rendering** is React calling your components. It never starts on its own: something has to **trigger** it.",
      "There are two reasons for a component to render. It is its **first render**, or **state was updated** in it or in one of its parents, however far up.",
    ],
    changes: [
      { sign: "+", text: "reason 1: the first render" },
      { sign: "+", text: "reason 2: a state update, here or above" },
    ],
    highlight: [6, 28],
    renderTag: "before any render",
    scene: { enters: true, packets: [], pane: "reasons", tree: {}, dom: {} },
  },
  {
    title: "The first render",
    label: "First",
    kind: "under-the-hood",
    body: [
      "`createRoot` takes a DOM node, and calling `render` on it triggers the first render. React calls the **root component**, `App`.",
      "Rendering is **recursive**. `App` returns `Header` and `Gallery`, so React calls those next. `Gallery` returns `Photo` and `Caption`, and so on until no components are left.",
    ],
    changes: [{ sign: "+", text: "5 components called, from App down" }],
    highlight: [5, 6, 14, 15, 29, 30],
    renderTag: "render #1",
    scene: {
      packets: ["render"],
      pane: "root",
      tree: { rendered: everything },
      dom: {},
      focus: "tree",
    },
  },
  {
    title: "Then the first commit",
    label: "Commit",
    kind: "concept",
    body: [
      "Calling components puts nothing on screen yet. React does that next, when it **commits** to the DOM.",
      "On the first render, rendering has already created the DOM nodes. Commit then uses `appendChild()` to put them all on the page.",
    ],
    changes: [{ sign: "+", text: "every DOM node, appended" }],
    highlight: [21, 28, 36, 40],
    renderTag: "commit #1",
    scene: {
      packets: ["commit"],
      pane: "firstCommit",
      tree: {},
      dom: { photo: 1 },
      focus: "dom",
    },
  },
  {
    title: "A state update triggers",
    label: "Update",
    kind: "concept",
    body: [
      "Clicking Next calls `setIndex`. Updating a component's state **queues a render** automatically.",
      "The state belongs to `Gallery`, so `Gallery` is where this render starts.",
    ],
    changes: [{ sign: "~", text: "Gallery's index: 0 → 1" }],
    highlight: [25, 28],
    renderTag: "click",
    scene: {
      click: true,
      packets: ["setState"],
      pane: "click",
      tree: { badges: { Gallery: "state updated" } },
      dom: { photo: 1 },
      focus: "tree",
    },
  },
  {
    title: "Not from the top",
    label: "Start",
    kind: "under-the-hood",
    body: [
      "On the first render React started at the root. This time it calls the component **whose state was updated**: `Gallery`.",
      "`App` is Gallery's parent and `Header` sits beside it. Neither has an update of its own or above it, so React does not call them.",
    ],
    changes: [
      { sign: "~", text: "Gallery: called again" },
      { sign: "=", text: "App, Header: not called" },
    ],
    highlight: [24, 25],
    renderTag: "render #2",
    scene: {
      packets: ["render"],
      pane: "restart",
      tree: { rendered: ["Gallery"], skipped: outside },
      dom: { photo: 1 },
      focus: "tree",
    },
  },
  {
    title: "Everything it renders, too",
    label: "Cascade",
    kind: "concept",
    body: [
      "`Gallery` returns `<Photo>` and `<Caption>`, so React renders them as well. Had they rendered components of their own, those would be next.",
      "This is the **re-render cascade**: when a parent renders, every component it renders renders too.",
    ],
    changes: [{ sign: "~", text: "Photo, Caption: called again" }],
    highlight: [29, 30, 35, 39],
    renderTag: "render #2",
    scene: {
      packets: [],
      pane: "cascade",
      tree: { rendered: cascade, skipped: outside },
      dom: { photo: 1 },
      focus: "tree",
    },
  },
  {
    title: "Same props, still rendered",
    label: "Props",
    kind: "gotcha",
    body: [
      "It is easy to think a component renders again only when its props change. `Caption` takes **no props at all**, and React still calls it.",
      "What matters is that its parent rendered it, not whether anything passed to it is different.",
    ],
    changes: [{ sign: "~", text: "Caption: nothing new, rendered anyway" }],
    highlight: [30, 39, 40],
    renderTag: "render #2",
    scene: {
      packets: [],
      pane: "props",
      tree: {
        rendered: cascade,
        skipped: outside,
        badges: { Photo: "new number", Caption: "no props" },
      },
      dom: { photo: 1 },
      focus: "tree",
    },
  },
  {
    title: "Rendered is not changed",
    label: "DOM",
    kind: "gotcha",
    body: [
      "Three components rendered, but that does not mean three parts of the page changed. **React only changes DOM nodes if there's a difference between renders.**",
      "The only difference is the number in `Photo`'s paragraph, so commit updates that and leaves the button and the caption alone.",
    ],
    changes: [
      { sign: "~", text: "Photo 1 → Photo 2" },
      { sign: "=", text: "button, caption: untouched" },
    ],
    highlight: [28, 36, 40],
    renderTag: "commit #2",
    scene: {
      packets: ["commit"],
      pane: "compare",
      tree: { rendered: cascade, skipped: outside },
      dom: { photo: 2, from: 1 },
      focus: "dom",
    },
  },
  {
    title: "Why it rendered",
    label: "Recap",
    kind: "concept",
    body: [
      "A component renders on the **first render**, or when state is **updated** in it or in one of its parents.",
      "Rendering is **recursive**, so an update high in the tree reaches every component beneath it. Commit then changes only what differs in the DOM.",
      "Skipping some of that work is possible; it comes later, in Performance.",
    ],
    highlight: [6, 28, 29, 30],
    renderTag: "recap",
    scene: {
      packets: [],
      pane: "recap",
      tree: {},
      dom: { photo: 2 },
    },
  },
]

export const whyAComponentReRenders: Lesson<ReRenderScene> = {
  slug: "why-a-component-re-renders",
  title: "Why a component re-renders",
  subtitle:
    "See what makes React call a component, how one render spreads down the tree, and why the DOM changes far less.",
  minutes: 5,
  codeFile: "Gallery app",
  code,
  sources: [
    { title: "Render and Commit", url: "https://react.dev/learn/render-and-commit" },
    {
      title: "Understanding Your UI as a Tree",
      url: "https://react.dev/learn/understanding-your-ui-as-a-tree",
    },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
