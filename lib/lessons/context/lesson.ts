import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type ContextScene } from "./scene"

const code = `import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

export default function App() {
  return (
    <ThemeProvider>
      <Page />
    </ThemeProvider>
  );
}

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme("dark")}>
        Dark mode
      </button>
      {children}
    </ThemeContext>
  );
}

function Page() {
  return <Title />;
}

function Title() {
  const theme = useContext(ThemeContext);
  return <h1 className={theme}>Settings</h1>;
}

// Another way to write the value
<ThemeContext value={{ theme }}>`

type StepInput = Omit<Step<ContextScene>, "motionMs">

const steps: StepInput[] = [
  {
    title: "Props go one level at a time",
    label: "Problem",
    kind: "concept",
    body: [
      "`Title` needs the theme, which `ThemeProvider` holds in state. `Page` sits between them and has no use for it.",
      "With props, every component on the way down would have to pass it on. **Context** lets a component further down read it directly.",
    ],
    highlight: [14, 26, 27, 31],
    renderTag: "render #1",
    scene: {
      enters: true,
      packets: [],
      pane: {
        title: "passing it as a prop",
        rows: [
          { text: "ThemeProvider", note: "has theme" },
          { text: "Page", note: "only passes it" },
          { text: "Title", note: "uses it" },
        ],
      },
      tree: {},
      theme: "light",
    },
  },
  {
    title: "Create a context",
    label: "Create",
    kind: "concept",
    body: [
      '`createContext("light")` makes a context object. It **holds no current value** itself: it names a kind of information that components can provide or read.',
      'The argument is the **default value**, used only when there is no provider above the reader.',
    ],
    highlight: [3],
    renderTag: "outside any render",
    scene: {
      packets: [],
      pane: {
        title: "ThemeContext",
        rows: [{ text: "default", note: '"light"' }],
      },
      tree: {},
      theme: "light",
      focus: "trigger",
    },
  },
  {
    title: "Provide a value",
    label: "Provide",
    kind: "concept",
    body: [
      "Rendering `<ThemeContext value={theme}>` provides `theme` to **everything below it** in the tree.",
      "It adds nothing to the DOM. `Page` is passed in as `children`, and it needs no theme prop.",
    ],
    changes: [{ sign: "+", text: 'ThemeContext provides "light"' }],
    highlight: [16, 20, 21],
    renderTag: "render #1",
    scene: {
      packets: [],
      pane: {
        title: "the provider",
        rows: [
          { text: "value", note: '"light"' },
          { text: "reaches", note: "all below" },
        ],
      },
      tree: { lit: ["ThemeContext"], badges: { ThemeContext: "light" } },
      theme: "light",
      focus: "tree",
    },
  },
  {
    title: "React looks upward",
    label: "Read",
    kind: "under-the-hood",
    body: [
      "`useContext(ThemeContext)` gives `Title` the value of the **closest provider above** it.",
      "Picture React walking up from `Title`: past `Page`, to `ThemeContext`. How many components lie in between makes no difference.",
    ],
    changes: [{ sign: "=", text: 'Title reads "light"' }],
    highlight: [30, 31, 32],
    renderTag: "render #1",
    scene: {
      packets: [],
      pane: {
        title: "looking up from Title",
        rows: [
          { text: "Page", note: "not a provider" },
          { text: "ThemeContext", note: "found" },
        ],
      },
      tree: {
        lit: ["Title", "Page", "ThemeContext"],
        badges: { ThemeContext: "light", Title: "reads light" },
      },
      theme: "light",
      focus: "tree",
    },
  },
  {
    title: "Only providers above count",
    label: "Above",
    kind: "gotcha",
    body: [
      "A component never reads a provider that it **returns itself**. `useContext` in `ThemeProvider` would not see the `<ThemeContext>` in its own JSX.",
      'With no provider above, you get the default, `"light"`. That is easy to miss, because nothing throws.',
    ],
    goodToKnow:
      "Providers can be nested. A provider lower in the tree overrides the value for the components below it.",
    highlight: [3, 13, 16],
    renderTag: "render #1",
    scene: {
      packets: [],
      pane: {
        title: "who reads what",
        rows: [
          { text: "Title", note: "provided value" },
          { text: "ThemeProvider", note: "default" },
          { text: "App", note: "default" },
        ],
      },
      tree: {
        lit: ["ThemeProvider", "App"],
        badges: { ThemeContext: "light" },
      },
      theme: "light",
      focus: "tree",
    },
  },
  {
    title: "The value changes",
    label: "Update",
    kind: "concept",
    body: [
      "Clicking **Dark mode** sets state in `ThemeProvider`, so React renders it again. `App` is above and is not called.",
      "The `<Page />` element in `children` was made by `App`, so it is **the very same object** as last time. React can skip `Page`.",
    ],
    changes: [
      { sign: "~", text: 'value: "light" → "dark"' },
      { sign: "=", text: "Page: not called" },
    ],
    highlight: [14, 17, 20],
    renderTag: "render #2",
    scene: {
      click: true,
      packets: ["setState"],
      pane: {
        title: "setTheme",
        rows: [
          { text: "ThemeProvider", note: "renders" },
          { text: "children", note: "same element" },
        ],
      },
      tree: {
        lit: ["ThemeProvider"],
        skipped: ["App", "Page"],
        badges: { ThemeContext: "dark" },
      },
      theme: "light",
      focus: "tree",
    },
  },
  {
    title: "Readers render anyway",
    label: "Consumers",
    kind: "under-the-hood",
    body: [
      "React compares the old and new values with `Object.is`. They differ, so it renders **every component that reads this context** below the provider.",
      "`Title` renders even though `Page`, its parent, was skipped. Then React commits the new `className`.",
    ],
    changes: [
      { sign: "~", text: "Title: called again" },
      { sign: "~", text: 'h1 class: "light" → "dark"' },
    ],
    goodToKnow:
      "Had the state lived in `App`, `Page` would have re-rendered too, as part of the usual cascade from a parent.",
    highlight: [31, 32],
    renderTag: "render #2",
    scene: {
      packets: ["setState", "commit"],
      pane: {
        title: "Object.is",
        rows: [
          { text: "before", note: '"light"' },
          { text: "after", note: '"dark"' },
          { text: "readers", note: "render" },
        ],
      },
      tree: {
        lit: ["ThemeProvider", "Title"],
        skipped: ["App", "Page"],
        badges: { ThemeContext: "dark", Title: "reads dark" },
      },
      theme: "dark",
      from: "light",
    },
  },
  {
    title: "A new object is a new value",
    label: "Objects",
    kind: "gotcha",
    body: [
      "`value={{ theme }}` creates a **new object** on every render of `ThemeProvider`. `Object.is` sees a change even when `theme` is the same.",
      "So whenever `ThemeProvider` renders for any reason, every reader renders too.",
    ],
    goodToKnow:
      "Passing the string itself avoids this. When you need an object, React has ways to keep the same one between renders, covered in a later Module.",
    highlight: [35],
    renderTag: "other version",
    scene: {
      packets: [],
      pane: {
        title: "same contents",
        rows: [
          { text: "before", note: "object A" },
          { text: "after", note: "object B" },
          { text: "Object.is", note: "false" },
        ],
      },
      tree: { lit: ["Title"], badges: { ThemeContext: "{ theme }" } },
      theme: "dark",
      focus: "trigger",
    },
  },
  {
    title: "Provide, read, update",
    label: "Recap",
    kind: "concept",
    body: [
      "A component reads context from the **closest provider above** it, or gets the default.",
      "When the provided value changes, React renders the components that read it, even below ones it skips.",
    ],
    highlight: [3, 16, 31],
    renderTag: "recap",
    scene: {
      packets: [],
      pane: {
        title: "context",
        rows: [
          { text: "createContext", note: "default" },
          { text: "<ThemeContext>", note: "provides" },
          { text: "useContext", note: "reads" },
          { text: "new value", note: "readers render" },
        ],
      },
      tree: { badges: { ThemeContext: "dark" } },
      theme: "dark",
    },
  },
]

export const context: Lesson<ContextScene> = {
  slug: "context",
  title: "Context",
  subtitle:
    "See how a component reads a value from far above it, and why it re-renders when that value changes.",
  minutes: 5,
  codeFile: "App.js",
  code,
  sources: [
    {
      title: "Passing Data Deeply with Context",
      url: "https://react.dev/learn/passing-data-deeply-with-context",
    },
    { title: "useContext", url: "https://react.dev/reference/react/useContext" },
    { title: "memo", url: "https://react.dev/reference/react/memo" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
