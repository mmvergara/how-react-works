import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type HeapObject, type ImmutableScene } from "./scene"

const code = `import { useState } from "react";

function Profile() {
  const [person, setPerson] = useState({
    name: "Niki",
    art: { city: "Hamburg" },
  });
  const [tags, setTags] = useState(["clay"]);

  function mutateName() {
    person.name = "Frida";
    setPerson(person);
  }

  function replaceName() {
    setPerson({ ...person, name: "Frida" });
  }

  function pushTag() {
    tags.push("wood");
    setTags(tags);
  }

  function addTag() {
    setTags([...tags, "wood"]);
  }

  function removeTag() {
    setTags(tags.filter((tag) => tag !== "clay"));
  }

  function shoutTags() {
    setTags(tags.map((tag) => tag.toUpperCase()));
  }

  function shallowMove() {
    const next = { ...person };
    next.art.city = "Delhi";
    setPerson(next);
  }

  function move() {
    setPerson({
      ...person,
      art: { ...person.art, city: "Delhi" },
    });
  }

  // ...returns the name, city, tags and a button for each handler
}`

type StepInput = Omit<Step<ImmutableScene>, "motionMs">

const person = (id: string, name: string, art: string, nested = false): HeapObject => ({
  id,
  nested,
  fields: [
    { name: "name", value: `"${name}"` },
    { name: "art", value: `→ ${art}`, pointsTo: art },
  ],
})

const art = (id: string, city: string): HeapObject => ({
  id,
  nested: true,
  fields: [{ name: "city", value: `"${city}"` }],
})

const list = (id: string, ...items: string[]): HeapObject => ({
  id,
  fields: items.map((item, index) => ({ name: `${index}`, value: `"${item}"` })),
})

const profile = (name: string, city: string): [string, string][] => [
  ["name", name],
  ["city", city],
]

const shownTags = (...tags: string[]): [string, string][] => [["tags", tags.join(", ")]]

const nikiStart = {
  objects: [person("A", "Niki", "B"), art("B", "Hamburg")],
  dom: profile("Niki", "Hamburg"),
}

const tagsStart = { objects: [list("D", "clay")], dom: shownTags("clay") }

const steps: StepInput[] = [
  {
    title: "State can hold objects",
    label: "Objects",
    kind: "concept",
    body: [
      "`person` is an object, and `art` inside it points to **another** object. React keeps the one you gave `useState` as state.",
      "JavaScript lets you change an object's contents. That's called a **mutation**. Treat every object and array in state as **read-only** instead.",
    ],
    changes: [
      { sign: "+", text: "state is object A" },
      { sign: "+", text: "A.art points to object B" },
    ],
    highlight: [4, 5, 6, 7],
    renderTag: "first render",
    scene: {
      enters: true,
      topic: "person",
      page: 1,
      packets: ["render", "commit"],
      objects: [person("A", "Niki", "B"), art("B", "Hamburg")],
      state: "A",
      dom: profile("Niki", "Hamburg"),
      focus: "objects",
    },
  },
  {
    title: "Mutate, set, and nothing happens",
    label: "Mutate",
    kind: "gotcha",
    body: [
      "`mutateName` writes into object A, then hands **the same object** back to `setPerson`.",
      "React compares the old and next state with `Object.is`. Both are A, so they're identical, and React will **skip re-rendering the component and its children**. The page still says Niki.",
    ],
    goodToKnow:
      "react.dev calls this skip an optimization: in some cases React may still need to call your component before skipping the children.",
    changes: [
      { sign: "~", text: 'A.name: "Niki" → "Frida"' },
      { sign: "=", text: "Object.is(A, A) is true" },
      { sign: "=", text: "page still shows Niki" },
    ],
    highlight: [10, 11, 12],
    renderTag: "a click",
    scene: {
      topic: "person",
      page: 1,
      handler: "mutateName",
      packets: ["setState"],
      objects: [person("A", "Frida", "B"), art("B", "Hamburg")],
      state: "A",
      compared: { current: "A", next: "A" },
      dom: profile("Niki", "Hamburg"),
      focus: "compare",
    },
  },
  {
    title: "A copy is a new object",
    label: "Spread",
    kind: "under-the-hood",
    body: [
      "Start again from a fresh page. `{ ...person, name: \"Frida\" }` creates a **new** object: it copies A's fields, then replaces `name`.",
      "`Object.is(A, C)` is `false`, so React renders with C, and the page catches up.",
    ],
    goodToKnow:
      "Changing an object you have just created is fine, because no other code refers to it yet.",
    changes: [
      { sign: "+", text: "new object C" },
      { sign: "=", text: "Object.is(A, C) is false" },
      { sign: "~", text: "page: Niki → Frida" },
    ],
    highlight: [15, 16],
    renderTag: "fresh page: a click, then a render",
    scene: {
      topic: "person",
      page: 2,
      handler: "replaceName",
      start: nikiStart,
      packets: ["setState", "render", "commit"],
      objects: [person("A", "Niki", "B"), person("C", "Frida", "B"), art("B", "Hamburg")],
      state: "C",
      compared: { current: "A", next: "C" },
      dom: profile("Frida", "Hamburg"),
    },
  },
  {
    title: "push changes the same array",
    label: "push",
    kind: "gotcha",
    body: [
      "Arrays are objects too. `tags.push` adds to array D itself, so `setTags(tags)` passes D back and React ignores the update.",
      "`splice`, `pop`, `sort` and `arr[i] = x` also change the array you already have.",
    ],
    changes: [
      { sign: "~", text: 'D gains "wood"' },
      { sign: "=", text: "Object.is(D, D) is true" },
      { sign: "=", text: "page still shows clay" },
    ],
    highlight: [19, 20, 21],
    renderTag: "a click",
    scene: {
      topic: "tags",
      page: 3,
      handler: "pushTag",
      start: tagsStart,
      packets: ["setState"],
      objects: [list("D", "clay", "wood")],
      state: "D",
      compared: { current: "D", next: "D" },
      dom: shownTags("clay"),
      focus: "compare",
    },
  },
  {
    title: "Spread makes a new array",
    label: "[...arr]",
    kind: "under-the-hood",
    body: [
      "Start again from a fresh page. `[...tags, \"wood\"]` builds a **new** array E holding the old items plus one, and leaves D alone.",
      "D and E are different arrays, so React renders.",
    ],
    changes: [
      { sign: "+", text: "new array E" },
      { sign: "=", text: 'D is still ["clay"]' },
      { sign: "~", text: "page: clay → clay, wood" },
    ],
    highlight: [24, 25],
    renderTag: "fresh page: a click, then a render",
    scene: {
      topic: "tags",
      page: 4,
      handler: "addTag",
      start: tagsStart,
      packets: ["setState", "render", "commit"],
      objects: [list("D", "clay"), list("E", "clay", "wood")],
      state: "E",
      compared: { current: "D", next: "E" },
      dom: shownTags("clay", "wood"),
    },
  },
  {
    title: "filter removes without mutating",
    label: "filter",
    kind: "under-the-hood",
    body: [
      "To remove an item, filter it out. `filter` returns a **new** array of the items that pass and doesn't modify the original.",
    ],
    changes: [
      { sign: "+", text: 'new array F without "clay"' },
      { sign: "~", text: "page: clay, wood → wood" },
    ],
    highlight: [28, 29],
    renderTag: "a click, then a render",
    scene: {
      topic: "tags",
      page: 4,
      handler: "removeTag",
      packets: ["setState", "render", "commit"],
      objects: [list("E", "clay", "wood"), list("F", "wood")],
      state: "F",
      compared: { current: "E", next: "F" },
      dom: shownTags("wood"),
    },
  },
  {
    title: "map changes items in a new array",
    label: "map",
    kind: "under-the-hood",
    body: [
      "To change or replace items, use `map`. It returns a **new** array made from what your function returns for each item.",
      "Same pattern every time: work out the next array, then set it.",
    ],
    changes: [
      { sign: "+", text: "new array G" },
      { sign: "~", text: "page: wood → WOOD" },
    ],
    highlight: [32, 33],
    renderTag: "a click, then a render",
    scene: {
      topic: "tags",
      page: 4,
      handler: "shoutTags",
      packets: ["setState", "render", "commit"],
      objects: [list("F", "wood"), list("G", "WOOD")],
      state: "G",
      compared: { current: "F", next: "G" },
      dom: shownTags("WOOD"),
    },
  },
  {
    title: "Spread only copies one level",
    label: "Shallow",
    kind: "gotcha",
    body: [
      "`{ ...person }` makes a new outer object H, but its `art` points to the **same** object B.",
      "So `next.art.city = \"Delhi\"` is still a mutation. React renders because H is new, yet the old state A has changed too: its city is no longer Hamburg.",
    ],
    changes: [
      { sign: "+", text: "new object H" },
      { sign: "~", text: 'B.city: "Hamburg" → "Delhi"' },
      { sign: "~", text: "A, the old state, sees Delhi too" },
    ],
    highlight: [36, 37, 38, 39],
    renderTag: "fresh page: a click, then a render",
    scene: {
      topic: "person",
      page: 5,
      handler: "shallowMove",
      start: nikiStart,
      packets: ["setState", "render", "commit"],
      objects: [person("A", "Niki", "B"), person("H", "Niki", "B"), art("B", "Delhi")],
      state: "H",
      compared: { current: "A", next: "H" },
      dom: profile("Niki", "Delhi"),
      focus: "objects",
    },
  },
  {
    title: "Copy every level on the path",
    label: "Every level",
    kind: "under-the-hood",
    body: [
      "Start fresh again. To change `person.art.city`, make a new `art` object **and** a new `person` that points to it.",
      "Copy from the thing you're changing all the way up to the top. A and B stay exactly as the earlier render saw them.",
    ],
    changes: [
      { sign: "+", text: "new objects I and J" },
      { sign: "=", text: 'B.city is still "Hamburg"' },
      { sign: "~", text: "page: Hamburg → Delhi" },
    ],
    highlight: [43, 44, 45, 46],
    renderTag: "fresh page: a click, then a render",
    scene: {
      topic: "person",
      page: 6,
      handler: "move",
      start: nikiStart,
      packets: ["setState", "render", "commit"],
      objects: [
        person("A", "Niki", "B"),
        person("I", "Niki", "J"),
        art("B", "Hamburg"),
        art("J", "Delhi"),
      ],
      state: "I",
      compared: { current: "A", next: "I" },
      dom: profile("Niki", "Delhi"),
    },
  },
  {
    title: "Replace, don't mutate",
    label: "Recap",
    kind: "concept",
    body: [
      "Treat state as **read-only**. Give the setter a new object or array: spread to copy or add, `filter` to remove, `map` to change items.",
      "Spread is **shallow**, so copy every level on the path to your change.",
    ],
    highlight: [16, 25, 44, 45],
    renderTag: "all the handlers",
    scene: {
      topic: "person",
      page: 6,
      packets: [],
      objects: [person("I", "Niki", "J"), art("J", "Delhi")],
      state: "I",
      dom: profile("Niki", "Delhi"),
      recap: true,
    },
  },
]

export const immutableUpdates: Lesson<ImmutableScene> = {
  slug: "immutable-updates",
  title: "Immutable updates",
  subtitle: "See why React ignores a mutated object, and how a copy gets it to render.",
  minutes: 6,
  codeFile: "Profile.jsx",
  code,
  sources: [
    {
      title: "Updating Objects in State",
      url: "https://react.dev/learn/updating-objects-in-state",
    },
    {
      title: "Updating Arrays in State",
      url: "https://react.dev/learn/updating-arrays-in-state",
    },
    { title: "useState", url: "https://react.dev/reference/react/useState" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
