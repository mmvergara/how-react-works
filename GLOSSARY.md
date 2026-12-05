# How React Works

An interactive course that explains what React does under the hood, one animated Step at a time.

## Course structure

**Course**:
The whole ordered set of Modules the site teaches.

**Module**:
A numbered group of related Lessons, such as "01. Describing the UI".
_Avoid_: Chapter, Section, Unit

**Lesson**:
One self-contained explainer made of ordered Steps, such as "How a render works".
_Avoid_: Tutorial, Page

**Locked**:
A Lesson that is listed in the Course but not yet playable.
_Avoid_: Disabled, unavailable

**Step**:
One numbered beat of a Lesson: its explanation, its highlighted code, and the state of every Zone at that moment.
_Avoid_: Slide, Frame

**Step kind**:
The label on a Step that says what sort of beat it is: Concept, Under the hood, or Gotcha.

**Source**:
A primary document that a Lesson's facts are checked against and that learners are pointed to for further reading: a react.dev page where one covers the claim, otherwise React's own repository (source code or RFCs).
_Avoid_: Reference (react.dev uses that word for its API pages), citation

**Code panel**:
The component source shown beside the Stage, with the lines relevant to the current Step highlighted.

**Play**:
Watching a Lesson hands-free: each Step animates, holds for reading, then advances, stopping at the last Step.
_Avoid_: Autoplay, slideshow

## Rendering rules

**Pure**:
Said of a component that returns the same JSX for the same inputs and changes nothing that existed before it was called.
_Avoid_: Stateless, immutable

**Local mutation**:
Changing a variable or object created during the same call, which leaves a component pure.

**Side effect**:
A change a program makes beyond calculating a result, such as saving data; it does not belong in rendering.

**StrictMode**:
A wrapper that adds development-only checks to the tree inside it, including calling each component function twice.
_Avoid_: Debug mode

## Trees

**Render tree**:
The tree of the components rendered in a single render, with an arrow from each parent to each child it renders. Conditional rendering can change it from one render to the next. It differs from the Element tree, which holds the plain objects components return, Host elements included: the Render tree shows components and leaves Host elements out.
_Avoid_: Element tree (not the same thing), Component tree

**Top-level component**:
A component near the root of the Render tree; it affects the rendering performance of every component beneath it.

**Leaf component**:
A component with no child components in the Render tree.

**Module dependency tree**:
The tree of an app's modules, with an arrow for each `import`. Its nodes are modules (usually files), not components, and bundlers read it.
_Avoid_: Render tree

**UI tree**:
The tree React matches state against: components and Host elements, each at a position under its parent.
_Avoid_: Render tree (it leaves Host elements out)

**Position**:
A child's place under its parent in the UI tree; a Key, when given, is part of it. React preserves state while the same type stays at the same position.
_Avoid_: Line, JSX tag (where code is written does not decide it)

**Context**:
A way for a component to read a value from far above it without props passing it down. The value comes from the closest provider above, or is the context's default.

**Provider**:
The context element, such as `<ThemeContext value={theme}>`, that supplies a value to everything below it.

## The Stage

**Stage**:
The canvas where a Lesson's diagram is drawn and animated.
_Avoid_: Scene, Board

**Zone**:
One region of the Stage showing one part of React's pipeline, such as Component code, Element tree, Fiber tree or Real DOM.

**Element tree**:
The tree of plain objects a component returns, often called the virtual DOM. Distinct from the Real DOM.
_Avoid_: Virtual DOM (except when introducing the term)

**Host element**:
An element whose type is a string such as `"li"`; it maps directly to a Real DOM node.
_Avoid_: DOM element, native element

**Component element**:
An element whose type is a component function such as `ProductRow`; React renders it to find out what it stands for.
_Avoid_: Component instance

**Key**:
A string or number that identifies an element among its siblings. It is stored on the element, never in its props.
_Avoid_: ID (an item's id is a common source for its key, not the same thing)

**Real DOM**:
The browser's actual nodes, shown as a live-looking preview.

**Packet**:
An animated label such as `render`, `setState` or `commit` that travels between Zones; its arrival is what makes the target Zone change.

**Connector**:
The dashed path between two Zones that a Packet travels along.

## Updates

**State**:
A component's memory: values React keeps between renders, private to each copy of the component on screen.
_Avoid_: Local variable (it starts over on every render)

**Setter function**:
The second item `useState` returns; calling it stores a new state value and asks React to render again.
_Avoid_: Updater (that is the function you can pass to a setter)

**Hook**:
A function whose name starts with `use`, such as `useState`, called at the top level while a component renders.

**Hook list**:
The list React keeps for each copy of a component, one entry per Hook, matched to the Hook calls by their order.
_Avoid_: Hook table, hook map

**Snapshot**:
The state values one render sees, together with the JSX and event handlers made from them. They stay fixed, even in code that runs after a later render.
_Avoid_: Copy, stale state

**Update queue**:
The list of pending state updates a component holds until React next renders it.

**Batch**:
A group of state updates that React applies in a single render and a single commit.
_Avoid_: Debounce, merge

**Mutation**:
Changing the contents of an object or array that already exists. State is treated as read-only: it is replaced with a new object or array, not mutated.
_Avoid_: Update (that is asking React for a new state value)

**Shallow copy**:
A new object or array whose items are the same values as the original's, so any object nested inside is shared by both. Spread syntax makes one.
_Avoid_: Clone, deep copy

**Re-render cascade**:
When a component re-renders, every component it renders re-renders too, whether or not its props changed.
_Avoid_: Propagation, bubbling

**Bailout**:
React skipping a component's render because nothing it depends on has changed, for example a `memo` component with equal props.
_Avoid_: Skip, cache hit

**Entrance**:
The animation a node plays when it is new or changed in a Step. Nodes carried over from the previous Step are already in place.
_Avoid_: Pop-in, intro animation

## Escape hatches

**Escape hatch**:
A way to step outside React's data flow, such as a ref, for information that rendering does not need.
_Avoid_: Workaround, bypass

**Ref**:
A plain object with a `current` property that React keeps for a component between renders but does not watch. Changing `current` does not render. A ref most often holds a DOM node.
_Avoid_: Ref variable, instance variable

**Attach**:
The commit-phase act of putting a host element's DOM node into a ref's `current`; React sets it back to `null` when the element leaves the page.
_Avoid_: Bind, connect

**Effect**:
Work React runs after a commit so a component can synchronize with something outside React, such as a network connection or a browser API. `useEffect` normally runs after the browser has painted the updated screen.
_Avoid_: Side effect (for the React concept), watcher

**Dependency array**:
The second argument to `useEffect`, listing the reactive values the Effect reads. React re-runs the Effect after a commit only when one of those values changed.
_Avoid_: Watch list, trigger list

**Cleanup function**:
The function an Effect returns to stop or undo its setup. React runs it before the Effect runs again and when the component unmounts.
_Avoid_: Teardown, destroy

**Paint**:
The browser's step that turns committed DOM changes into visible pixels. `useEffect` normally runs after the paint; `useLayoutEffect` runs before it.
_Avoid_: Render (for the browser step), draw
