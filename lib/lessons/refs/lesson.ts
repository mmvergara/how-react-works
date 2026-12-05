import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type RefsScene } from "./scene"

const code = `import { useRef } from "react";

export default function SearchBar() {
  const inputRef = useRef(null);
  const clicks = useRef(0);

  function handleClick() {
    clicks.current = clicks.current + 1;
    inputRef.current.focus();
  }

  return (
    <div>
      <input ref={inputRef} placeholder="Search" />
      <button onClick={handleClick}>
        Focus
      </button>
    </div>
  );
}

// A ref can hold any value, not just a DOM node.
// Changing it does not render:
const countRef = useRef(0);
countRef.current = countRef.current + 1;

// If a value is shown on screen, use state instead:
const [count, setCount] = useState(0);

// Don't read a DOM ref while rendering:
// It is null until the first commit.
<p>{inputRef.current}</p>`

type StepInput = Omit<Step<RefsScene>, "motionMs">

const hookList = (inputRef: string, clicks: string, from?: { inputRef?: string; clicks?: string }) => ({
  title: "hook list",
  slots: [
    {
      name: "inputRef",
      value: `{ current: ${inputRef} }`,
      from: from?.inputRef ? `{ current: ${from.inputRef} }` : undefined,
      note: "same object",
    },
    {
      name: "clicks",
      value: `{ current: ${clicks} }`,
      from: from?.clicks ? `{ current: ${from.clicks} }` : undefined,
      note: "not watched",
    },
  ],
})

const steps: StepInput[] = [
  {
    title: "React keeps two kinds of memory",
    label: "Ref vs state",
    kind: "concept",
    body: [
      "State holds values that affect what is on screen. When state changes, React calls the component again.",
      "A **ref** is the other kind of memory: a value React keeps between renders but **does not watch**. Use one when a handler needs a value and the screen does not.",
    ],
    changes: [{ sign: "+", text: "inputRef and clicks: two refs" }],
    highlight: [4, 5],
    renderTag: "render #1",
    scene: {
      enters: true,
      packets: [],
      component: {
        title: "render #1",
        rows: [
          { text: "useRef(null)", note: "{ current: null }" },
          { text: "useRef(0)", note: "{ current: 0 }" },
          { text: "<input ref={inputRef} />", note: "the DOM node" },
        ],
      },
      memory: hookList("null", "0"),
      dom: { focused: false },
      focus: "memory",
    },
  },
  {
    title: "useRef returns a box",
    label: "The box",
    kind: "concept",
    body: [
      "Calling `useRef(null)` returns a plain JavaScript object: `{ current: null }`. The argument only sets its **initial** value.",
      "React stores that object and hands the **same one** back on every render. Unlike state, changing `current` never queues a render.",
    ],
    goodToKnow:
      "The object belongs to the component: you can read and write `current` whenever you like, including inside an event handler.",
    highlight: [4, 5],
    renderTag: "render #1",
    scene: {
      packets: [],
      component: {
        title: "the same object",
        rows: [
          { text: "useRef(null)", note: "returns object A" },
          { text: "next render", note: "returns object A" },
          { text: "inputRef.current", note: "yours to change" },
        ],
      },
      memory: hookList("null", "0"),
      dom: { focused: false },
      focus: "memory",
    },
  },
  {
    title: "The ref prop asks for the node",
    label: "Attach",
    kind: "concept",
    body: [
      "Writing `<input ref={inputRef}>` tells React to put that input's **DOM node** into `inputRef.current`.",
      "React does it during **commit**, once the DOM node exists. On the first render, `current` is still `null`.",
    ],
    goodToKnow:
      "A ref on your own component only reaches the DOM if that component passes it on. `<MyInput ref={ref} />` needs a matching `<input ref={ref} />` inside `MyInput`.",
    changes: [
      { sign: "+", text: "<input> created in the DOM" },
      { sign: "~", text: "inputRef.current: null → <input>" },
    ],
    highlight: [14],
    renderTag: "render #1",
    scene: {
      packets: ["commit", "attach"],
      component: {
        title: "the ref prop",
        rows: [
          { text: "<input ref={inputRef}>", note: "asks for the node" },
          { text: "commit", note: "React sets current" },
          { text: "inputRef.current", note: "the input node" },
        ],
      },
      memory: hookList("<input>", "0", { inputRef: "null" }),
      dom: { focused: false, attach: true },
      focus: "memory",
    },
  },
  {
    title: "Focus is a browser call",
    label: "Use",
    kind: "under-the-hood",
    body: [
      "Clicking **Focus** runs `handleClick`. It reads the input node from `inputRef.current` and calls the browser's `focus()` on it.",
      "No state is set, so React does not render or commit. The focus moves because the browser changed the page, not React.",
    ],
    changes: [
      { sign: "~", text: "clicks.current: 0 → 1" },
      { sign: "=", text: "no render, no commit" },
    ],
    highlight: [7, 8, 9],
    renderTag: "event handler",
    scene: {
      click: true,
      packets: [],
      component: {
        title: "handleClick",
        rows: [
          { text: "clicks.current + 1", note: "0 → 1" },
          { text: "inputRef.current", note: "the input node" },
          { text: ".focus()", note: "a browser call" },
        ],
      },
      memory: hookList("<input>", "1", { clicks: "0" }),
      dom: { focused: true },
      focus: "dom",
    },
  },
  {
    title: "Changing a ref doesn't render",
    label: "No render",
    kind: "gotcha",
    body: [
      "`clicks.current` goes up on every click, but nothing on screen changes. React does not notice, because a ref is not state.",
      "If a value is **used on screen**, keep it in state. A ref is for what a handler needs and the user never sees.",
    ],
    goodToKnow:
      "A ref changes immediately. State inside an old render keeps its snapshot until React renders again.",
    changes: [
      { sign: "~", text: "clicks.current: 1 → 2" },
      { sign: "=", text: "screen: unchanged" },
    ],
    highlight: [8, 24, 25],
    renderTag: "same click",
    scene: {
      click: true,
      packets: [],
      component: {
        title: "no state, no render",
        rows: [
          { text: "clicks.current + 1", note: "1 → 2" },
          { text: "setState", note: "not called", tone: "muted" },
          { text: "render", note: "not queued", tone: "muted" },
        ],
      },
      memory: hookList("<input>", "2", { clicks: "1" }),
      dom: { focused: true },
      focus: "memory",
    },
  },
  {
    title: "Not ready while rendering",
    label: "Timing",
    kind: "under-the-hood",
    body: [
      "Suppose something above `SearchBar` sets state, so `SearchBar` renders again. During that render, React has not updated the DOM or the refs yet. On the first render `inputRef.current` is `null`; now it still holds the node from the **previous** commit.",
      "So read a ref from an event handler, not from the component body. Acting after the page changes is the job of an Effect, covered later.",
    ],
    goodToKnow:
      "When a ref's element leaves the page, React sets `current` back to `null`.",
    changes: [
      { sign: "~", text: "render #2" },
      { sign: "=", text: "refs change only in commit" },
    ],
    highlight: [30, 31, 32],
    renderTag: "render #2",
    scene: {
      packets: ["render"],
      component: {
        title: "during render",
        rows: [
          { text: "inputRef.current", note: "last commit's node" },
          { text: "first render", note: "null", tone: "muted" },
          { text: "commit", note: "when it is set" },
        ],
      },
      memory: hookList("<input>", "2"),
      dom: { focused: true },
      focus: "component",
    },
  },
  {
    title: "State renders; refs don't",
    label: "Recap",
    kind: "concept",
    body: [
      "Use state for values the screen shows. Use a ref for values that only event handlers need, or for a DOM node you have to call a browser method on.",
      "Remember the two rules: do not read or write `current` while rendering, and do not expect a ref change to update the screen.",
    ],
    highlight: [4, 5, 8, 9],
    renderTag: "recap",
    scene: {
      packets: [],
      component: {
        title: "state vs ref",
        rows: [
          { text: "useState", note: "renders" },
          { text: "useRef", note: "no render" },
          { text: "ref.current", note: "not during render" },
        ],
      },
      memory: hookList("<input>", "2"),
      dom: { focused: true },
    },
  },
]

export const refs: Lesson<RefsScene> = {
  slug: "refs",
  title: "Refs",
  subtitle:
    "See what a ref holds, how React attaches a DOM node to it, and why changing one never renders.",
  minutes: 5,
  codeFile: "SearchBar.js",
  code,
  sources: [
    {
      title: "Referencing Values with Refs",
      url: "https://react.dev/learn/referencing-values-with-refs",
    },
    {
      title: "Manipulating the DOM with Refs",
      url: "https://react.dev/learn/manipulating-the-dom-with-refs",
    },
    { title: "useRef", url: "https://react.dev/reference/react/useRef" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
