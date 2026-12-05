import type { Lesson, Step } from "@/lib/course/types"

import { DIRECT_CALL, planScene, type CveScene } from "./scene"

const code = `function ProductRow({ name, likes }) {
  return (
    <li>
      <span>{name}</span>
      <button>♥ {likes}</button>
    </li>
  );
}

export function ProductList({ products }) {
  return (
    <ul>
      {products.map((p) => (
        <ProductRow key={p.id} name={p.name} likes={p.likes} />
      ))}
    </ul>
  );
}`

type StepInput = Omit<Step<CveScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "A component is a recipe",
    label: "Recipes",
    kind: "concept",
    body: [
      "The list is now split in two. `ProductRow` draws one product: its name and like count. `ProductList` draws the `<ul>` and one row per product.",
      "Both are **components**: functions you write once. On their own they don't put anything on screen, the same way a recipe isn't a meal.",
    ],
    goodToKnow:
      "Component names start with a capital letter. That's how the compiler tells `<ProductRow />` apart from a tag like `<li>`.",
    changes: [
      { sign: "+", text: "ProductRow: one product" },
      { sign: "+", text: "ProductList: the list" },
    ],
    highlight: [1, 8, 10, 18],
    scene: {
      packets: [],
      components: { enters: true },
      tree: { mode: "empty" },
      focus: "components",
    },
  },
  {
    title: "Rendering ProductList returns elements",
    label: "Render",
    kind: "under-the-hood",
    body: [
      "React renders `ProductList`. It returns a `<ul>` element holding three `<ProductRow />` elements, one per product.",
      "Notice what's missing: no `<li>`, no `<button>`. `ProductList` never called `ProductRow`. It only described it, with an element whose `type` is the `ProductRow` function and whose props are `name` and `likes`.",
    ],
    changes: [
      { sign: "+", text: "<ul> element" },
      { sign: "+", text: "3 <ProductRow /> elements, not rendered yet" },
    ],
    highlight: [12, 13, 14, 15, 16],
    renderTag: "render ProductList",
    scene: {
      packets: ["renderList"],
      components: {},
      tree: { mode: "folded", enters: true },
      focus: "tree",
    },
  },
  {
    title: "Two kinds of element",
    label: "Kinds",
    kind: "concept",
    body: [
      'An element whose `type` is a string, like `"ul"` or `"li"`, is a **Host element**. React knows what it means: it maps straight to a DOM node.',
      "An element whose `type` is a function, like `ProductRow`, is a **Component element**. React doesn't know what it stands for until it renders that function.",
    ],
    changes: [
      { sign: "=", text: "<ul>: Host element" },
      { sign: "=", text: "<ProductRow>: Component element ×3" },
    ],
    highlight: [12, 14],
    renderTag: "render ProductList",
    scene: {
      packets: [],
      components: {},
      tree: { mode: "folded" },
      mark: "kinds",
      focus: "tree",
    },
  },
  {
    title: "React renders each Component element",
    label: "Unfold",
    kind: "under-the-hood",
    body: [
      "For each `<ProductRow />` element, React calls `ProductRow` with that element's props. Each call returns an `<li>` with a `<span>` and a `<button>`.",
      "Each element brings its own `name` and `likes`, so the same function describes the Lamp, the Desk and the Chair.",
      "One recipe, three dishes: one function, three different rows.",
    ],
    changes: [
      { sign: "+", text: "3 × <li><span/><button/></li>" },
      { sign: "=", text: "likes props: 3, 8, 5" },
    ],
    highlight: [1, 2, 3, 4, 5, 6],
    renderTag: "render ProductRow ×3",
    scene: {
      packets: ["renderRow"],
      components: {},
      tree: { mode: "unfolded", enters: true },
      focus: "tree",
    },
  },
  {
    title: "Only Host elements reach the DOM",
    label: "Host",
    kind: "concept",
    body: [
      "Once every component has rendered, the Host elements are what become DOM nodes on the page: one `<ul>`, three `<li>`, three `<span>` and three `<button>`.",
      "Component elements never become DOM nodes. Open the browser's inspector and you'll find no `<ProductRow>` tag. They carry the type and props that React renders from.",
    ],
    changes: [
      { sign: "+", text: "10 Host elements → 10 DOM nodes" },
      { sign: "=", text: "ProductRow: no DOM node" },
    ],
    highlight: [3, 4, 5, 6, 12, 16],
    renderTag: "render ProductRow ×3",
    scene: {
      packets: [],
      components: {},
      tree: { mode: "unfolded" },
      mark: "host",
      focus: "tree",
    },
  },
  {
    title: "Don't call a component yourself",
    label: "Calling",
    kind: "gotcha",
    body: [
      `Swap \`<ProductRow ... />\` for \`${DIRECT_CALL}\`. The page shows the same text, but the tree differs: the function runs inside \`ProductList\`, so its \`<li>\` lands straight in the \`<ul>\`.`,
      "There's no `ProductRow` element any more, so `ProductRow` never appears in React's tree. The `key` went with the element: the returned `<li>` elements have none, and React warns about it. Let React call your components, so it knows they're there.",
    ],
    changes: [
      { sign: "-", text: "3 ProductRow elements" },
      { sign: "~", text: "ProductRow() now runs inside ProductList" },
    ],
    highlight: [14],
    renderTag: "render ProductList",
    scene: {
      packets: ["renderList"],
      components: { calledDirectly: true },
      tree: { mode: "inlined", enters: true },
      focus: "tree",
    },
  },
  {
    title: "Components describe, elements are described",
    label: "Recap",
    kind: "concept",
    body: [
      "A **component** is a function you write once.",
      "An **element** is a plain object describing one use of it, or one DOM tag.",
      "Rendering unfolds Component elements, one level at a time, until only **Host elements** are left. Those are what become DOM nodes on the page.",
    ],
    highlight: [],
    renderTag: "render ProductRow ×3",
    scene: {
      packets: ["renderList", "renderRow"],
      components: {},
      tree: { mode: "unfolded", enters: true },
      recap: true,
    },
  },
]

export const componentsVsElements: Lesson<CveScene> = {
  slug: "components-vs-elements",
  title: "Components vs elements",
  subtitle:
    "See how one component function becomes many elements, and why only Host elements ever reach the page.",
  minutes: 5,
  codeFile: "ProductList.jsx",
  code,
  sources: [
    { title: "Your First Component", url: "https://react.dev/learn/your-first-component" },
    { title: "Passing Props to a Component", url: "https://react.dev/learn/passing-props-to-a-component" },
    { title: "createElement", url: "https://react.dev/reference/react/createElement" },
    { title: "React calls Components and Hooks", url: "https://react.dev/reference/rules/react-calls-components-and-hooks" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
