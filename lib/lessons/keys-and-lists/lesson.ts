import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type KeysScene } from "./scene"

const code = `function ProductRow({ name }) {
  return <li>{name}</li>;
}

export function Shop({ products, deals }) {
  return (
    <div>
      <ul>
        {products.map((p) => (
          <ProductRow key={p.id} name={p.name} />
        ))}
      </ul>
      <ul>
        {deals.map((p) => (
          <ProductRow key={p.id} name={p.name} />
        ))}
      </ul>
    </div>
  );
}`

type StepInput = Omit<Step<KeysScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "A list starts as data",
    label: "Data",
    kind: "concept",
    body: [
      "The shop's products live in an array. Each item is an object with an `id` and a `name`.",
      "You don't write one `<ProductRow />` by hand for each. `Shop` builds them from the array, so the page follows the data.",
    ],
    changes: [{ sign: "+", text: "products: 3 items" }],
    highlight: [5, 9],
    scene: {
      packets: [],
      data: { enters: true },
      tree: { mode: "empty" },
      focus: "data",
    },
  },
  {
    title: "map() returns an array of elements",
    label: "map",
    kind: "under-the-hood",
    body: [
      "When `Shop` renders, `products.map(...)` calls your arrow function once per item. Each call returns a `<ProductRow />` element.",
      "The result is a plain JavaScript **array of elements**, in the same order as the data. That array becomes the children of the `<ul>`.",
      "React accepts an array of elements wherever it accepts one element.",
    ],
    changes: [{ sign: "+", text: "<ul> children: array of 3 elements" }],
    highlight: [9, 10, 11],
    renderTag: "render Shop",
    scene: {
      packets: ["render"],
      data: {},
      tree: { mode: "list", enters: true },
      focus: "tree",
    },
  },
  {
    title: "A key names each item",
    label: "Keys",
    kind: "concept",
    body: [
      "Each element in the array carries a `key`: a string or number that identifies its item among the others. Here it comes from the data's `id`.",
      "Position alone can't do that, because items can be sorted, inserted or deleted. A key stays with its item, so React can tell which is which later.",
      'Leave it out and React warns that each child in a list should have a unique `key` prop.',
    ],
    changes: [{ sign: "+", text: "keys \"31\", \"47\", \"52\"" }],
    highlight: [10],
    renderTag: "render Shop",
    scene: {
      packets: [],
      data: {},
      tree: { mode: "list" },
      mark: "keys",
      focus: "tree",
    },
  },
  {
    title: "Unique among siblings, not everywhere",
    label: "Siblings",
    kind: "concept",
    body: [
      "The Desk is also in `deals`, so key `\"47\"` appears twice on the page. That's fine: the two elements sit in different arrays.",
      "A key only has to be unique among its **siblings**, the items of one list. Two items with the same key in the same list would break that.",
    ],
    goodToKnow:
      "Database ids make good keys. For data created in the browser, assign an id once, when the item is created, with `crypto.randomUUID()` or a counter.",
    changes: [
      { sign: "+", text: "a second list: deals" },
      { sign: "=", text: "\"47\" in both lists is allowed" },
    ],
    highlight: [9, 10, 14, 15],
    renderTag: "render Shop",
    scene: {
      packets: ["render"],
      data: { enters: true, deals: true },
      tree: { mode: "siblings", enters: true },
      mark: "keys",
      focus: "tree",
    },
  },
  {
    title: "key never reaches your component",
    label: "Not a prop",
    kind: "gotcha",
    body: [
      "You wrote `key` beside `name`, but the element stores it beside `type`, not inside `props`.",
      "`ProductRow` receives `{ name }` and nothing else. Reading `key` inside it gives `undefined`: the key is a hint for React alone.",
    ],
    goodToKnow:
      "If a component needs the id, pass it twice: `<ProductRow key={p.id} id={p.id} />`.",
    changes: [
      { sign: "=", text: "key: \"47\" sits beside props" },
      { sign: "-", text: "props.key is undefined" },
    ],
    highlight: [1, 10],
    renderTag: "render Shop",
    scene: {
      packets: [],
      data: {},
      tree: { mode: "element", enters: true },
      focus: "tree",
    },
  },
  {
    title: "An index names a position, not an item",
    label: "Index",
    kind: "gotcha",
    body: [
      "Suppose you wrote `products.map((p, i) => ...)` with `key={i}`. Then a Rug is added to the top of the array.",
      "Every item moves down one place, but the keys stay put. Key `\"0\"` meant the Lamp and now means the Rug. React takes the key's word for it, which leads to subtle bugs.",
      "With `key={p.id}`, the Lamp would still be `\"31\"` wherever it moved.",
    ],
    goodToKnow:
      "With no key, React falls back to the index. Writing `key={i}` only silences the warning.",
    changes: [
      { sign: "+", text: "Rug at the top of products" },
      { sign: "~", text: "keys 0, 1, 2 now name other items" },
    ],
    highlight: [9, 10],
    renderTag: "render Shop again",
    scene: {
      packets: ["render"],
      data: { enters: true, inserted: true },
      tree: { mode: "compare", keys: "index", enters: true },
      focus: "tree",
    },
  },
  {
    title: "A random key names nothing",
    label: "Random",
    kind: "gotcha",
    body: [
      "`key={Math.random()}` makes a new key on every render. No key ever matches one from the render before.",
      "React can't recognise a single item, so it recreates every row and its DOM nodes each time. That's slow, and anything the user had typed into a row is lost.",
    ],
    changes: [{ sign: "-", text: "no key survives the next render" }],
    highlight: [10],
    renderTag: "render Shop again",
    scene: {
      packets: ["render"],
      data: { inserted: true },
      tree: { mode: "compare", keys: "random", enters: true },
      focus: "tree",
    },
  },
  {
    title: "One item, one stable key",
    label: "Recap",
    kind: "concept",
    body: [
      "`map()` turns an array of data into an array of elements.",
      "A `key` identifies an item **among its siblings**. It stays on the element and never reaches props.",
      "Keys must be stable, so take them from your data, not from the position or `Math.random()`.",
    ],
    highlight: [9, 10, 11],
    renderTag: "render Shop",
    scene: {
      packets: ["render"],
      data: {},
      tree: { mode: "list", enters: true },
      mark: "keys",
      recap: true,
    },
  },
]

export const keysAndLists: Lesson<KeysScene> = {
  slug: "keys-and-lists",
  title: "Keys & lists",
  subtitle:
    "See an array of data become an array of elements, and what the key on each one is for.",
  minutes: 5,
  codeFile: "Shop.jsx",
  code,
  sources: [
    { title: "Rendering Lists", url: "https://react.dev/learn/rendering-lists" },
    { title: "createElement", url: "https://react.dev/reference/react/createElement" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
