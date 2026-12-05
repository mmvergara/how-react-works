import type { Lesson, Step } from "@/lib/course/types"

import { planScene, type UseEffectScene } from "./scene"

const code = `import { useEffect, useState } from "react";

export default function ChatRoom() {
  const [roomId, setRoomId] = useState("general");
  const [nickname, setNickname] = useState("");

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.connect();

    return () => connection.disconnect();
  }, [roomId]);

  return (
    <div>
      <button onClick={() => setRoomId("travel")}>
        Switch room
      </button>
      <input
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        placeholder="Nickname"
      />
      <h1>Welcome to the {roomId} room!</h1>
    </div>
  );
}`

type StepInput = Omit<Step<UseEffectScene>, "motionMs">

const log = [
  { kind: "connect" as const, room: "general" },
  { kind: "disconnect" as const, room: "general" },
  { kind: "connect" as const, room: "travel" },
]

const steps: StepInput[] = [
  {
    title: "An Effect is for outside work",
    label: "Outside",
    kind: "concept",
    body: [
      "Rendering must stay pure: it calculates what the screen should look like. Event handlers do things, but only in response to a specific action.",
      "Some work fits neither. A chat component has to connect whenever it appears, no matter which click brought it there. An **Effect** is for side effects caused by rendering itself.",
    ],
    goodToKnow:
      "Effects are for stepping outside React: a network connection, a browser API, a third-party widget. If you only need to compute something from props or state, you probably don't need an Effect.",
    highlight: [7, 8, 9, 11, 12],
    renderTag: "render #1",
    scene: {
      enters: true,
      packets: [],
      component: {
        title: "ChatRoom · render #1",
        rows: [
          { text: 'useState("general")', note: "roomId" },
          { text: "useEffect(…, [roomId])", note: "outside work" },
          { text: "createConnection(roomId)", note: "a side effect" },
        ],
      },
      dom: { roomId: "general", nickname: "" },
      browser: { roomId: "general", nickname: "" },
      effect: {
        deps: "[roomId]",
        room: "general",
        log: [{ kind: "connect", room: "general" }],
        callout: "runs after the screen is on the page",
      },
      focus: "effect",
    },
  },
  {
    title: "Render, commit, paint, then effect",
    label: "Order",
    kind: "under-the-hood",
    body: [
      'Clicking **Switch room** sets `roomId` to `"travel"`. React calls `ChatRoom` again and works out the new elements.',
      "React commits those changes to the DOM. The browser then paints the updated page. Only after the paint does React run the Effect.",
    ],
    changes: [
      { sign: "~", text: 'roomId: "general" → "travel"' },
      { sign: "=", text: "screen: already shows travel" },
    ],
    highlight: [4, 7, 16],
    renderTag: "render #2",
    scene: {
      click: true,
      packets: ["commit", "paint"],
      component: {
        title: "ChatRoom · render #2",
        rows: [
          { text: 'setRoomId("travel")', note: "from the click" },
          { text: "useEffect", note: "waits" },
          { text: "[roomId]", note: '"travel"' },
        ],
      },
      dom: { roomId: "travel", nickname: "" },
      browser: { roomId: "travel", nickname: "" },
      effect: {
        deps: "[roomId]",
        room: "general",
        log: [{ kind: "connect", room: "general" }],
        callout: "still connected to general",
      },
      focus: "browser",
    },
  },
  {
    title: "The screen updates first",
    label: "After paint",
    kind: "under-the-hood",
    body: [
      "The Effect runs at the end of the commit, after the browser has painted. The page already shows the travel room while the old connection is still open.",
      "React then runs the previous cleanup, `disconnect(general)`, before the new setup, `connect(travel)`. The viewer never waits for any of this.",
    ],
    changes: [
      { sign: "-", text: "disconnect(general)" },
      { sign: "+", text: "connect(travel)" },
      { sign: "=", text: "screen: unchanged" },
    ],
    highlight: [7, 8, 9, 12],
    renderTag: "same render",
    scene: {
      packets: ["effect"],
      component: {
        title: "ChatRoom · render #2",
        rows: [
          { text: "disconnect(general)", note: "cleanup first" },
          { text: "connect(travel)", note: "then setup" },
          { text: "useEffect", note: "runs now" },
        ],
      },
      dom: { roomId: "travel", nickname: "" },
      browser: { roomId: "travel", nickname: "" },
      effect: {
        deps: "[roomId]",
        room: "travel",
        log,
        callout: "cleanup, then setup",
      },
      focus: "effect",
    },
  },
  {
    title: "A render can skip the Effect",
    label: "Dependencies",
    kind: "concept",
    body: [
      'Typing a nickname changes state, so `ChatRoom` renders and commits again. But the dependency array is `[roomId]`, and `roomId` is still `"travel"`.',
      "React compares each dependency with `Object.is`; since none changed, the Effect does not run. With `[]` it runs only after the first commit; with no array it runs after every commit.",
    ],
    goodToKnow:
      "Name every reactive value the Effect reads. The dependency array lists what the Effect depends on, not a schedule.",
    changes: [
      { sign: "~", text: 'nickname: "" → "Ada"' },
      { sign: "=", text: "[roomId]: unchanged" },
      { sign: "=", text: "Effect: skipped" },
    ],
    highlight: [5, 12, 21],
    renderTag: "render #3",
    scene: {
      packets: [],
      component: {
        title: "ChatRoom · render #3",
        rows: [
          { text: 'setNickname("Ada")', note: "typing" },
          { text: "useEffect", note: "waits" },
          { text: "[roomId]", note: "unchanged" },
        ],
      },
      dom: { roomId: "travel", nickname: "Ada" },
      browser: { roomId: "travel", nickname: "Ada" },
      effect: {
        deps: "[roomId]",
        room: "travel",
        log,
        skipped: true,
        callout: "no dependency changed",
      },
      focus: "effect",
    },
  },
  {
    title: "Cleanup runs before the next setup",
    label: "Cleanup",
    kind: "under-the-hood",
    body: [
      "The Effect returned `() => connection.disconnect()`. React calls that cleanup **before** running the Effect again with the new room, so only one connection is ever open.",
      "It also calls it when the component leaves the page. Each setup gets a matching cleanup, which is what lets an Effect survive its dependencies changing.",
    ],
    goodToKnow:
      "In development, Strict Mode mounts, cleans up, and mounts again once, so you should see connect, disconnect, connect. That probe is there to catch a missing cleanup.",
    highlight: [11, 12],
    renderTag: "render #2",
    scene: {
      packets: [],
      component: {
        title: "the cleanup",
        rows: [
          { text: "return () => disconnect()", note: "cleanup" },
          { text: "next setup", note: "after cleanup" },
          { text: "unmount", note: "cleanup again" },
        ],
      },
      dom: { roomId: "travel", nickname: "Ada" },
      browser: { roomId: "travel", nickname: "Ada" },
      effect: {
        deps: "[roomId]",
        room: "travel",
        log,
        callout: "cleanup runs before the next setup",
      },
      focus: "effect",
    },
  },
  {
    title: "Clicks can flip the order",
    label: "Gotcha",
    kind: "gotcha",
    body: [
      "The usual order is commit → paint → effect. But if the Effect was caused by an interaction such as a click, React **may** run it before the browser paints, so the event system can see the result immediately.",
      "That makes `useEffect` a poor place to measure or position the page; the screen may already have been shown. `useLayoutEffect`, next, runs before the paint and is the tool for that.",
    ],
    goodToKnow:
      "The paint-first behavior is the common case, not a guarantee. If the order matters, choose the Hook for the order you need.",
    highlight: [7, 8, 16],
    renderTag: "same click",
    scene: {
      packets: [],
      component: {
        title: "the order",
        rows: [
          { text: "commit", note: "first either way" },
          { text: "useEffect", note: "may run before paint" },
          { text: "useLayoutEffect", note: "always before paint" },
        ],
      },
      dom: { roomId: "travel", nickname: "Ada" },
      browser: { roomId: "travel", nickname: "Ada" },
      effect: {
        deps: "[roomId]",
        room: "travel",
        log,
        order: "before-paint",
        callout: "a click can run the Effect first",
      },
      focus: "effect",
    },
  },
  {
    title: "After the screen, outside React",
    label: "Recap",
    kind: "concept",
    body: [
      "An Effect synchronizes React with something outside it. It runs after a commit, and normally after the browser has painted the new screen.",
      "The dependency array says when it should run again, and the cleanup says how to undo the previous run. Use Effects for outside systems, not for values you can calculate while rendering.",
    ],
    highlight: [7, 11, 12],
    renderTag: "recap",
    scene: {
      packets: [],
      component: {
        title: "state vs effect",
        rows: [
          { text: "render", note: "pure calculation" },
          { text: "commit", note: "updates the DOM" },
          { text: "paint", note: "the browser" },
          { text: "useEffect", note: "external work" },
        ],
      },
      dom: { roomId: "travel", nickname: "Ada" },
      browser: { roomId: "travel", nickname: "Ada" },
      effect: {
        deps: "[roomId]",
        room: "travel",
        log,
        callout: "after the paint",
      },
    },
  },
]

export const useEffectTiming: Lesson<UseEffectScene> = {
  slug: "useeffect-timing",
  title: "useEffect timing",
  subtitle:
    "See when an Effect runs, what its dependencies control, and why the browser paints before it starts.",
  minutes: 5,
  codeFile: "ChatRoom.js",
  code,
  sources: [
    {
      title: "Synchronizing with Effects",
      url: "https://react.dev/learn/synchronizing-with-effects",
    },
    {
      title: "Lifecycle of Reactive Effects",
      url: "https://react.dev/learn/lifecycle-of-reactive-effects",
    },
    { title: "useEffect", url: "https://react.dev/reference/react/useEffect" },
  ],
  steps: steps.map((step) => ({
    ...step,
    motionMs: planScene(step.scene).end,
  })),
}
