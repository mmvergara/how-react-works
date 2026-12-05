import type { Lesson, Step } from "@/lib/course/types"

import { matchByOrder, planScene, type MemoryScene, type Slot } from "./scene"

const code = `import { useState } from "react";

const photos = ["Front", "Side", "Back"];

function BrokenGallery() {
  let index = 0;
  function handleNext() {
    index = index + 1;
  }
  return <button onClick={handleNext}>{photos[index]}</button>;
}

function Gallery() {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  function handleNext() {
    setIndex((index + 1) % photos.length);
  }
  return (
    <section>
      <button onClick={handleNext}>Next</button>
      <button onClick={() => setZoomed(!zoomed)}>Zoom</button>
      <Photo name={photos[index]} zoomed={zoomed} />
    </section>
  );
}

function SizedGallery({ showSize }) {
  if (showSize) {
    const [size, setSize] = useState("M"); // breaks the rule
  }
  const [index, setIndex] = useState(0);
  // ...
}

function FixedSizedGallery({ showSize }) {
  const [size, setSize] = useState("M");
  const [index, setIndex] = useState(0);
  // ... use size only when showSize is true
}

export function Page() {
  return (
    <>
      <Gallery />
      <Gallery />
    </>
  );
}`

type StepInput = Omit<Step<MemoryScene>, "motionMs">

/** The list React keeps for one copy of Gallery. */
function gallerySlots(index: string, from?: string): Slot[] {
  return [
    { name: "index", value: index, from },
    { name: "zoomed", value: "false" },
  ]
}

/** The two hook calls of one render of Gallery, and what they return. */
function galleryRows(index: string) {
  return [
    { code: "const [index, setIndex] = useState(0)", value: `[${index}, setIndex]` },
    { code: "const [zoomed, setZoomed] = useState(false)", value: "[false, setZoomed]" },
  ]
}

const sizedList: Slot[] = [
  { name: "size", value: '"M"' },
  { name: "index", value: "0" },
]
const kept = sizedList.map((slot) => slot.value)
const shifted = matchByOrder(kept, ["index"])
const matched = matchByOrder(kept, ["size", "index"])

const steps: StepInput[] = [
  {
    title: "A local variable changes nothing on screen",
    label: "Variable",
    kind: "gotcha",
    body: [
      "`BrokenGallery` keeps the photo number in an ordinary variable. Click the button and `handleNext` really does set `index` to 1.",
      "The page still says Front. Changing a local variable doesn't trigger a render, so React has no idea it should call the component again.",
    ],
    changes: [
      { sign: "~", text: "index: 0 → 1" },
      { sign: "=", text: "page still shows Front" },
    ],
    highlight: [6, 7, 8, 9, 10],
    renderTag: "render #1, then a click",
    scene: {
      enters: true,
      packets: [],
      click: 0,
      component: {
        title: "BrokenGallery · render #1",
        rows: [{ code: "let index", value: "1", from: "0" }],
      },
      memory: [],
      dom: { copies: [{ value: "Front" }] },
      focus: "component",
    },
  },
  {
    title: "The next render starts over",
    label: "Reset",
    kind: "gotcha",
    body: [
      "Suppose something else made React render `BrokenGallery` again. The call runs from the top, and `let index = 0` runs with it.",
      "Local variables don't persist between renders. To show the next photo, two things are needed: **keep** the value, and **ask** React to render again.",
    ],
    changes: [{ sign: "-", text: "index is 0 again" }],
    highlight: [5, 6],
    renderTag: "render #2",
    scene: {
      packets: ["render"],
      component: {
        title: "BrokenGallery · render #2",
        rows: [{ code: "let index", value: "0" }],
      },
      memory: [],
      dom: { copies: [{ value: "Front" }] },
      focus: "component",
    },
  },
  {
    title: "useState asks React to remember",
    label: "useState",
    kind: "concept",
    body: [
      "`useState(0)` returns a pair: the current **state** and a **setter function**. `[index, setIndex]` unpacks the two.",
      "On the first render the state is the initial value you passed, `0`. React keeps it outside your function, so it outlives the call.",
    ],
    goodToKnow:
      "Functions starting with `use` are called **Hooks**. They only work while React is rendering.",
    changes: [
      { sign: "+", text: "React keeps index: 0" },
      { sign: "+", text: "and zoomed: false" },
    ],
    highlight: [1, 14, 15],
    renderTag: "render #1",
    scene: {
      packets: ["render"],
      component: { title: "Gallery · render #1", rows: galleryRows("0") },
      memory: [gallerySlots("0")],
      dom: { copies: [{ value: "Front" }] },
      focus: "memory",
    },
  },
  {
    title: "The setter asks for a render",
    label: "Setter",
    kind: "under-the-hood",
    body: [
      "Click Next and `handleNext` calls `setIndex` with the next index.",
      "That does both jobs a variable couldn't: it tells React to remember that `index` is now `1`, and it asks React to render `Gallery` again.",
    ],
    changes: [
      { sign: "~", text: "kept index: 0 → 1" },
      { sign: "+", text: "a new render is requested" },
    ],
    highlight: [16, 17, 18, 21],
    renderTag: "a click",
    scene: {
      packets: ["setState"],
      click: 0,
      component: { title: "Gallery · render #1", rows: galleryRows("0") },
      memory: [gallerySlots("1", "0")],
      dom: { copies: [{ value: "Front" }] },
      focus: "memory",
    },
  },
  {
    title: "The next render gets the kept value",
    label: "Kept",
    kind: "under-the-hood",
    body: [
      "React calls `Gallery` again. The code still says `useState(0)`, but this time it returns `[1, setIndex]`.",
      "The initial value is only for the first render. After that, React hands back what it remembers, and the page shows Side.",
    ],
    changes: [
      { sign: "=", text: "useState(0) returns 1" },
      { sign: "~", text: "Front → Side" },
    ],
    highlight: [14, 23],
    renderTag: "render #2",
    scene: {
      packets: ["render"],
      component: { title: "Gallery · render #2", rows: galleryRows("1") },
      memory: [gallerySlots("1")],
      dom: { copies: [{ value: "Side", from: "Front" }] },
      focus: "component",
    },
  },
  {
    title: "A list, matched by call order",
    label: "Order",
    kind: "under-the-hood",
    body: [
      "`useState` is never told which variable you mean. `Gallery` calls it twice, and React can't see the names `index` and `zoomed`.",
      "Instead, React holds a **list** of state pairs for each component. Before a render it starts at the top, and each `useState` call takes the next pair.",
      "So the first call always gets the first pair, as long as the calls happen in the same order on every render.",
    ],
    changes: [
      { sign: "=", text: "1st call → 1st pair" },
      { sign: "=", text: "2nd call → 2nd pair" },
    ],
    highlight: [14, 15],
    renderTag: "render #3",
    scene: {
      packets: ["render"],
      component: { title: "Gallery · render #3", rows: galleryRows("1") },
      memory: [gallerySlots("1")],
      dom: { copies: [{ value: "Side" }] },
      mark: "order",
      focus: "memory",
    },
  },
  {
    title: "A hook in a condition shifts the list",
    label: "Condition",
    kind: "gotcha",
    body: [
      "`SizedGallery` first rendered with `showSize` true, so the list holds `size`, then `index`.",
      'Now `showSize` is false and the first call is skipped. The call for `index` is the first one made, so it lines up with the first pair, which holds `"M"`.',
      "Every Hook after a skipped one is out of step.",
    ],
    changes: [
      { sign: "-", text: "the size call is skipped" },
      { sign: "~", text: 'index lines up with "M"' },
    ],
    highlight: [28, 29, 30, 31, 32],
    renderTag: "render with showSize false",
    scene: {
      packets: ["render"],
      component: {
        title: "SizedGallery · showSize false",
        rows: [
          { code: 'useState("M")', value: "skipped", tone: "muted" },
          { code: "const [index] = useState(0)", value: shifted.index, tone: "bad" },
        ],
      },
      memory: [sizedList],
      dom: { copies: [], error: "may be an error" },
      mark: "order",
      focus: "component",
    },
  },
  {
    title: "Call Hooks at the top level",
    label: "Top level",
    kind: "concept",
    body: [
      "Call Hooks at the **top level** of your component, before any early `return`. Not in conditions, loops, nested functions or event handlers.",
      "`FixedSizedGallery` always calls both, in the same order. The condition moves to where `size` is **used**.",
    ],
    goodToKnow:
      "Need state only sometimes, or once per item in a loop? Move it into a new component and render that.",
    changes: [{ sign: "=", text: "same calls, same order, every render" }],
    highlight: [36, 37, 38, 39],
    renderTag: "render with showSize false",
    scene: {
      packets: ["render"],
      component: {
        title: "FixedSizedGallery · showSize false",
        rows: [
          { code: 'const [size] = useState("M")', value: matched.size },
          { code: "const [index] = useState(0)", value: matched.index },
        ],
      },
      memory: [sizedList],
      dom: { copies: [{ value: "Front" }] },
      mark: "order",
      focus: "component",
    },
  },
  {
    title: "Each copy has its own state",
    label: "Copies",
    kind: "concept",
    body: [
      "`Page` renders `<Gallery />` twice. One function, but React keeps a separate list for each copy on the screen.",
      "Click Next in the first and only its `index` changes. The second still shows Front.",
      "State is private: `Page` can't read it or change it.",
    ],
    changes: [
      { sign: "~", text: "first copy: index 0 → 1" },
      { sign: "=", text: "second copy: index 0" },
    ],
    highlight: [42, 43, 44, 45, 46, 47, 48, 49],
    renderTag: "a click in the first copy",
    scene: {
      packets: ["setState", "render"],
      click: 0,
      component: { title: "first Gallery · next render", rows: galleryRows("1") },
      memory: [gallerySlots("1", "0"), gallerySlots("0")],
      dom: { copies: [{ value: "Side", from: "Front" }, { value: "Front" }] },
      focus: "memory",
    },
  },
  {
    title: "React remembers, by call order",
    label: "Recap",
    kind: "concept",
    body: [
      "A local variable starts over on every render, and changing it doesn't trigger one.",
      "`useState` keeps a value between renders, and its setter asks React to render again.",
      "React matches Hooks by **call order**, so call them at the top level. Each copy of a component has its own state.",
    ],
    highlight: [14, 15, 17],
    renderTag: "render both galleries",
    scene: {
      packets: ["render"],
      component: { title: "first Gallery · a later render", rows: galleryRows("1") },
      memory: [gallerySlots("1"), gallerySlots("0")],
      dom: { copies: [{ value: "Side" }, { value: "Front" }] },
      recap: true,
    },
  },
]

export const stateIsAHooksMemory: Lesson<MemoryScene> = {
  slug: "state-is-a-hooks-memory",
  title: "State is a hook's memory",
  subtitle:
    "See why a local variable can't update the page, and how React remembers state from one render to the next.",
  minutes: 6,
  codeFile: "Gallery.jsx",
  code,
  sources: [
    {
      title: "State: A Component's Memory",
      url: "https://react.dev/learn/state-a-components-memory",
    },
    { title: "useState", url: "https://react.dev/reference/react/useState" },
    { title: "Rules of Hooks", url: "https://react.dev/reference/rules/rules-of-hooks" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
