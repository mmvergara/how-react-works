import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type PureScene } from "./scene"

const code = `import { StrictMode } from "react";

let count = 0;

function Tag({ name }) {
  count = count + 1;
  return <li>#{count} {name}</li>;
}

function PureTag({ name, number }) {
  return <li>#{number} {name}</li>;
}

function Shelf({ products }) {
  const rows = [];
  for (let i = 0; i < products.length; i++) {
    const { id, name } = products[i];
    rows.push(<PureTag key={id} name={name} number={i + 1} />);
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div>
      <button onClick={handlePrint}>Print</button>
      <ul>{rows}</ul>
    </div>
  );
}

export function App({ products }) {
  return (
    <StrictMode>
      <Shelf products={products} />
    </StrictMode>
  );
}`

type StepInput = Omit<Step<PureScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "Same inputs, same JSX",
    label: "Pure",
    kind: "concept",
    body: [
      "A **pure** function only calculates. It changes nothing that existed before it was called, and given the same inputs it returns the same result.",
      "`PureTag` is pure. Call it twice with the same props and you get the same `<li>` both times. React assumes every component you write works this way.",
    ],
    changes: [{ sign: "=", text: "same props → same <li>" }],
    highlight: [10, 11, 12],
    renderTag: "render PureTag twice",
    scene: {
      packets: [],
      outside: { enters: true },
      calls: { mode: "same", enters: true },
      focus: "calls",
    },
  },
  {
    title: "Changing something outside",
    label: "Impure",
    kind: "gotcha",
    body: [
      "`Tag` adds 1 to `count`, a variable declared outside it. Call it twice with the same `name` and you get `#1`, then `#2`.",
      "What it returns now depends on how many calls came before. React doesn't promise to call your components in any particular order, so you can't rely on that.",
    ],
    changes: [
      { sign: "~", text: "count: 0 → 2" },
      { sign: "-", text: "same props, different <li>" },
    ],
    highlight: [3, 5, 6, 7, 8],
    renderTag: "render Tag twice",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "again", enters: true },
      focus: "calls",
    },
  },
  {
    title: "Pass it in instead",
    label: "Props",
    kind: "concept",
    body: [
      "The fix is to hand the number over as a prop. `Shelf` works out `number={i + 1}`, and `PureTag` only reads it.",
      "Now each tag's JSX depends on its props alone. It doesn't matter which tag React calls first, or how often.",
    ],
    changes: [
      { sign: "+", text: "number prop: 1, 2, 3" },
      { sign: "=", text: "count is never touched" },
    ],
    highlight: [10, 11, 18],
    renderTag: "render Shelf",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "props", enters: true },
      focus: "calls",
    },
  },
  {
    title: "StrictMode calls it twice",
    label: "StrictMode",
    kind: "under-the-hood",
    body: [
      "An impure component can look fine for a long time. `<StrictMode>` helps you catch it: for the components inside it, React calls each component function **twice** in development.",
      "Suppose `Shelf` rendered `<Tag>` instead of `<PureTag>`. Each tag is called twice, `count` climbs to 6, and the page reads `#2`, `#4`, `#6`.",
    ],
    goodToKnow:
      "This happens only in development. In production StrictMode has no effect, so there is no extra call.",
    changes: [
      { sign: "~", text: "2 calls per component in development" },
      { sign: "-", text: "page shows #2, #4, #6" },
    ],
    highlight: [1, 5, 6, 7, 35, 36, 37],
    renderTag: "render in development",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "strict", enters: true },
      focus: "calls",
    },
  },
  {
    title: "A pure component doesn't notice",
    label: "Twice",
    kind: "under-the-hood",
    body: [
      "With `PureTag`, the second call returns exactly what the first did. The page reads `#1`, `#2`, `#3`, just as it would with one call each.",
      "StrictMode doesn't fix anything. It makes impurity visible while you're still building, and calling a pure function again changes nothing.",
    ],
    changes: [{ sign: "=", text: "both calls agree: #1, #2, #3" }],
    highlight: [10, 11, 35, 36, 37],
    renderTag: "render in development",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "strict-pure", enters: true },
      focus: "calls",
    },
  },
  {
    title: "Changing what you just made is fine",
    label: "Local",
    kind: "concept",
    body: [
      "`Shelf` calls `rows.push(...)` three times. That changes an array, yet `Shelf` stays pure.",
      "`rows` was created during this same call, and nothing outside could have seen it before. The next call starts with a fresh `[]`. This is called **local mutation**.",
    ],
    changes: [
      { sign: "+", text: "a new [] on each call" },
      { sign: "~", text: "3 pushes into it" },
    ],
    highlight: [15, 16, 17, 18, 19],
    renderTag: "render Shelf",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "local", enters: true },
      focus: "calls",
    },
  },
  {
    title: "Side effects go in event handlers",
    label: "Handlers",
    kind: "concept",
    body: [
      "Programs have to change things eventually: open a dialog, save data, start an animation. These are **side effects**, and they don't belong in rendering.",
      "They usually belong in an **event handler**. Rendering `Shelf` creates `handlePrint` but doesn't run it. It runs when someone clicks the button, so it doesn't need to be pure.",
    ],
    changes: [
      { sign: "=", text: "render: nothing printed" },
      { sign: "+", text: "click: window.print() runs" },
    ],
    highlight: [21, 22, 23, 27],
    renderTag: "render Shelf, then a click",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "handler", enters: true },
      focus: "calls",
    },
  },
  {
    title: "Render only calculates",
    label: "Recap",
    kind: "concept",
    body: [
      "A **pure** component returns the same JSX for the same inputs and changes nothing that existed before the call.",
      "`<StrictMode>` calls component functions twice in development to expose the ones that aren't.",
      "Local mutation is fine. Side effects usually go in event handlers.",
    ],
    highlight: [10, 11, 12, 35, 36, 37],
    renderTag: "render in development",
    scene: {
      packets: ["render"],
      outside: {},
      calls: { mode: "strict-pure", enters: true },
      recap: true,
    },
  },
]

export const pureComponentsAndStrictMode: Lesson<PureScene> = {
  slug: "pure-components-and-strictmode",
  title: "Pure components & StrictMode",
  subtitle:
    "See why a component must return the same JSX for the same inputs, and how calling it twice exposes one that doesn't.",
  minutes: 5,
  codeFile: "Shelf.jsx",
  code,
  sources: [
    { title: "Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    { title: "StrictMode", url: "https://react.dev/reference/react/StrictMode" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
