import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type JsxScene } from "./scene"

const code = `export function ProductList({ products, likes }) {
  return (
    <ul>
      {products.map((p, i) => (
        <li key={p.id} className="row">
          <span>{p.name}</span>
          <button>♥ {likes[i]}</button>
        </li>
      ))}
    </ul>
  );
}`

type StepInput = Omit<Step<JsxScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "JSX is not HTML",
    label: "JSX",
    kind: "concept",
    body: [
      "Inside `ProductList`, each product becomes an `<li>`. It looks like HTML, but browsers can't run JSX: it's a syntax extension to JavaScript.",
      "Let's follow one row, the **Desk**, from the JSX you write to what React actually receives.",
    ],
    changes: [{ sign: "+", text: "one <li> written in JSX" }],
    highlight: [5, 6, 7, 8],
    scene: {
      packets: [],
      jsx: { enters: true },
      compiled: { shown: false },
      object: { mode: "empty" },
      focus: "jsx",
    },
  },
  {
    title: "The compiler turns JSX into calls",
    label: "Compile",
    kind: "under-the-hood",
    body: [
      "Before your code reaches the browser, a compiler such as Babel, SWC or esbuild rewrites every JSX tag into a function call.",
      'The tag name becomes the first argument, `"li"`. The attributes and the children become one **props** object. The `key` travels on its own, as the last argument.',
      "This happens once, at build time. The calls haven't run yet.",
    ],
    goodToKnow:
      "Older setups compiled JSX to `React.createElement(...)`, which is why files used to need `import React`. The automatic runtime imports `jsx` for you. `jsxs` is the same function, used when the children are a fixed list.",
    changes: [
      { sign: "~", text: "<li> → jsxs(\"li\", props, key)" },
      { sign: "~", text: "<span>, <button> → jsx(...) calls" },
    ],
    highlight: [5, 6, 7, 8],
    scene: {
      packets: ["compile"],
      jsx: {},
      compiled: { shown: true, enters: true },
      object: { mode: "empty" },
      focus: "compiled",
    },
  },
  {
    title: "Calling jsx() returns a plain object",
    label: "Element",
    kind: "concept",
    body: [
      "When `ProductList` renders, those calls run. Each one returns a small object: a React **element**.",
      'It holds the `type` (`"li"`), the `key` (`"desk"`) and the `props`. The expressions now have values: the Desk\'s name and its 8 likes.',
      "That's all an element is: a description of what should be on screen. It has no DOM node and no behaviour.",
    ],
    changes: [{ sign: "+", text: "{ type: \"li\", key: \"desk\", props }" }],
    highlight: [5],
    scene: {
      packets: ["call"],
      jsx: {},
      compiled: { shown: true },
      object: { mode: "collapsed", enters: true },
      focus: "object",
    },
  },
  {
    title: "Nested elements are built from the inside out",
    label: "Nesting",
    kind: "under-the-hood",
    body: [
      "The `<span>` and `<button>` calls sit inside the `<li>` call's props. JavaScript evaluates arguments before it calls a function, so the inner calls run first.",
      "The `<span>` element is built, then the `<button>`, and only then the `<li>` that holds them both in `props.children`.",
      "Nesting JSX nests objects. The tree you see in your code is the tree of elements React gets.",
    ],
    changes: [
      { sign: "+", text: "1. <span> element" },
      { sign: "+", text: "2. <button> element" },
      { sign: "+", text: "3. <li> element holding both" },
    ],
    highlight: [5, 6, 7, 8],
    scene: {
      packets: ["call"],
      jsx: {},
      compiled: { shown: true, order: true },
      object: { mode: "nested", enters: true },
      focus: "compiled",
    },
  },
  {
    title: "$$typeof keeps JSON out",
    label: "$$typeof",
    kind: "gotcha",
    body: [
      "Every element carries `$$typeof: Symbol(react.transitional.element)`. React checks it before it trusts an object as an element.",
      "Say a bug lets `p.name` be an object parsed from user-supplied JSON, shaped like an element and asking for raw HTML.",
      "JSON can't hold a Symbol, so the forged object has no `$$typeof`. React refuses to render it and throws instead of injecting the HTML.",
    ],
    changes: [
      { sign: "-", text: "forged element rejected" },
      { sign: "=", text: "no HTML injected" },
    ],
    highlight: [6],
    scene: {
      packets: ["call"],
      jsx: {},
      compiled: { shown: true },
      object: { mode: "json", enters: true },
      focus: "object",
    },
  },
  {
    title: "JSX, calls, objects",
    label: "Recap",
    kind: "concept",
    body: [
      "**Compile**, once at build time: JSX becomes `jsx()` calls.",
      "**Call**, on every render: those calls return plain element objects, inner ones first.",
      "React reads those objects to decide what the page should look like. The next Lesson shows what happens when an element's `type` is one of your components instead of a tag.",
    ],
    highlight: [],
    scene: {
      packets: ["compile", "call"],
      jsx: {},
      compiled: { shown: true },
      object: { mode: "nested", enters: true },
      recap: true,
    },
  },
]

export const jsxToElements: Lesson<JsxScene> = {
  slug: "jsx-to-elements",
  title: "JSX to elements",
  subtitle:
    "Watch the compiler turn one JSX row into function calls, and those calls into the plain objects React reads.",
  minutes: 4,
  codeFile: "ProductList.jsx",
  code,
  sources: [
    { title: "Writing Markup with JSX", url: "https://react.dev/learn/writing-markup-with-jsx" },
    { title: "createElement", url: "https://react.dev/reference/react/createElement" },
    { title: "ReactJSXElement.js", url: "https://github.com/facebook/react/blob/main/packages/react/src/jsx/ReactJSXElement.js" },
    { title: "ReactSymbols.js", url: "https://github.com/facebook/react/blob/main/packages/shared/ReactSymbols.js" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
