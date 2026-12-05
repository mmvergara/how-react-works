import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type UiTreeScene } from "./scene"

const code = `// App.js
import FancyText from "./FancyText.js";
import InspirationGenerator from "./InspirationGenerator.js";
import Copyright from "./Copyright.js";

export default function App({ pick }) {
  return (
    <>
      <FancyText title text="Get Inspired App" />
      <InspirationGenerator pick={pick}>
        <Copyright year={2004} />
      </InspirationGenerator>
    </>
  );
}

// InspirationGenerator.js
import FancyText from "./FancyText.js";
import Color from "./Color.js";
import inspirations from "./inspirations.js";

export default function InspirationGenerator({ pick, children }) {
  const inspiration = inspirations[pick];
  return (
    <>
      <p>Your inspirational {inspiration.type} is:</p>
      {inspiration.type === "quote"
        ? <FancyText text={inspiration.value} />
        : <Color value={inspiration.value} />}
      {children}
    </>
  );
}

// FancyText.js
export default function FancyText({ title, text }) {
  return title ? <h1>{text}</h1> : <h3>{text}</h3>;
}

// Color.js
export default function Color({ value }) {
  return <div style={{ backgroundColor: value }} />;
}

// Copyright.js
export default function Copyright({ year }) {
  return <p>© {year}</p>;
}

// inspirations.js
export default [
  { type: "quote", value: "Ambition is putting a ladder against the sky." },
  { type: "color", value: "#B73636" },
];`

type StepInput = Omit<Step<UiTreeScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "Components nest into a tree",
    label: "Nesting",
    kind: "concept",
    body: [
      "Components render other components, which makes each one a **parent** or a **child**. Draw those relationships for one render and you get the **render tree**.",
      "`App` is the **root**: the first component React renders. Each arrow points from a parent to a child it renders. With `pick={0}` the inspiration is a quote.",
    ],
    changes: [
      { sign: "+", text: "App → FancyText, InspirationGenerator" },
      { sign: "+", text: "InspirationGenerator → FancyText, Copyright" },
    ],
    highlight: [6, 9, 10, 11, 28],
    renderTag: "render with pick={0}",
    scene: {
      packets: ["render"],
      opening: true,
      pane: "quote",
      tree: "quote",
      builds: true,
      focus: "tree",
    },
  },
  {
    title: "No HTML tags in it",
    label: "Components",
    kind: "under-the-hood",
    body: [
      "These components return `<h1>`, `<h3>` and `<p>`, yet none of them is in the tree. The render tree is made of **components** only.",
      "That sets it apart from the **element tree**, the objects components return, where host elements such as `\"h1\"` do appear.",
    ],
    changes: [{ sign: "-", text: "<h1>, <h3>, <p>: not nodes" }],
    highlight: [26, 37, 47],
    renderTag: "render with pick={0}",
    scene: { packets: [], pane: "returns", tree: "quote", focus: "code" },
  },
  {
    title: "Who renders Copyright?",
    label: "Children",
    kind: "gotcha",
    body: [
      "`<Copyright />` is written in `App`, between `InspirationGenerator`'s tags. JSX placed there arrives as the `children` prop.",
      "`InspirationGenerator` is the one that renders it, with `{children}`. So in the render tree, `Copyright` is its child, not a child of `App`.",
    ],
    changes: [{ sign: "~", text: "written in App, child of InspirationGenerator" }],
    highlight: [10, 11, 12, 22, 30],
    renderTag: "render with pick={0}",
    scene: {
      packets: [],
      pane: "children",
      tree: "quote",
      mark: "copyright",
      focus: "tree",
    },
  },
  {
    title: "Different data, different tree",
    label: "Condition",
    kind: "concept",
    body: [
      "A render tree describes **one** render. With **conditional rendering**, a parent can render different children depending on the data it is given.",
      "Render with `pick={1}` instead and the inspiration is a color. The condition picks `<Color>`, so `Color` stands where the second `FancyText` was.",
    ],
    changes: [
      { sign: "-", text: "FancyText (quote)" },
      { sign: "+", text: "Color" },
    ],
    highlight: [27, 28, 29],
    renderTag: "render with pick={1}",
    scene: {
      packets: ["render"],
      pane: "color",
      tree: "color",
      builds: true,
      focus: "tree",
    },
  },
  {
    title: "Every branch it could take",
    label: "Branches",
    kind: "concept",
    body: [
      "To sum up both renders, draw each conditional child with a dashed arrow, read as “renders?”.",
      "Any single render takes one of the two: `FancyText` or `Color`. The solid arrows are there either way.",
    ],
    changes: [{ sign: "~", text: "2 dashed arrows: one is taken per render" }],
    highlight: [27, 28, 29],
    renderTag: "either render",
    scene: { packets: [], pane: "branches", tree: "both", builds: true, focus: "tree" },
  },
  {
    title: "Top-level and leaf components",
    label: "Top & leaf",
    kind: "concept",
    body: [
      "Even though the tree can differ between renders, it still shows where each component tends to sit.",
      "**Top-level components** sit near the root and affect everything beneath them, here `InspirationGenerator`. **Leaf components** are near the bottom and have no child components, such as `Copyright` and both `FancyText`s.",
    ],
    changes: [{ sign: "=", text: "root, top-level, leaf" }],
    highlight: [10, 36, 37, 41, 42, 46, 47],
    renderTag: "render with pick={0}",
    scene: {
      packets: [],
      pane: "roles",
      tree: "quote",
      builds: true,
      mark: "roles",
      focus: "tree",
    },
  },
  {
    title: "What sits beneath matters",
    label: "Beneath",
    kind: "under-the-hood",
    body: [
      "A top-level component affects the rendering performance of **every component beneath it**. Here, `InspirationGenerator` has two below it.",
      "A leaf has none below it. Top-level components also often hold the most complexity, so the tree helps you see where to look when rendering is slow.",
    ],
    changes: [
      { sign: "~", text: "InspirationGenerator: 2 beneath" },
      { sign: "=", text: "a leaf: 0 beneath" },
    ],
    highlight: [10, 11, 12, 28, 30],
    renderTag: "render with pick={0}",
    scene: {
      packets: [],
      pane: "beneath",
      tree: "quote",
      mark: "beneath",
      focus: "tree",
    },
  },
  {
    title: "A second tree: the imports",
    label: "Modules",
    kind: "concept",
    body: [
      "The same app has another tree. In the **module dependency tree**, each node is a module (here, a file) and each arrow is an `import`.",
      "`App.js` is the root module, also called the entry point. A bundler follows this tree to work out which modules to ship to the browser.",
    ],
    changes: [{ sign: "+", text: "one arrow per import" }],
    highlight: [2, 3, 4, 18, 19, 20],
    renderTag: "no render needed",
    scene: { packets: [], pane: "imports", tree: "modules", builds: true, focus: "tree" },
  },
  {
    title: "Similar, but not the same",
    label: "Compare",
    kind: "gotcha",
    body: [
      "`inspirations.js` is in this tree although it isn't a component. The render tree holds only components.",
      "`Copyright.js` hangs under `App.js`, which imports it. In the render tree, `Copyright` hangs under `InspirationGenerator`, which renders it without ever importing it.",
    ],
    changes: [
      { sign: "+", text: "inspirations.js: a module, not a component" },
      { sign: "~", text: "Copyright.js: under App.js" },
    ],
    highlight: [4, 11, 20, 30],
    renderTag: "no render needed",
    scene: {
      packets: [],
      pane: "compare",
      tree: "modules",
      mark: "differences",
      focus: "tree",
    },
  },
  {
    title: "Two trees, two questions",
    label: "Recap",
    kind: "concept",
    body: [
      "The **render tree** shows which components render which, in one render. Conditional rendering can change it from one render to the next.",
      "**Top-level** components affect everything beneath them; **leaves** have no child components.",
      "The **module dependency tree** shows which modules import which, and is what a bundler reads.",
    ],
    highlight: [9, 10, 11, 27, 28, 29],
    renderTag: "render with pick={0}",
    scene: {
      packets: ["render"],
      pane: "recap",
      tree: "quote",
      builds: true,
      recap: true,
    },
  },
]

export const yourUiAsATree: Lesson<UiTreeScene> = {
  slug: "your-ui-as-a-tree",
  title: "Your UI as a tree",
  subtitle:
    "See which components render which, how a condition changes that picture, and why it differs from the tree of imports.",
  minutes: 6,
  codeFile: "Inspirations app",
  code,
  sources: [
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
