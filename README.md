# How React Works

Animated, step-by-step lessons on what React does under the hood.

Each Lesson plays out on a Stage: watch a component render into an Element tree, see React work out what changed, and spot the single DOM node a click actually changes. Step through at your own pace, or press Play and watch it run.

## Course

The Course follows [react.dev's Learn path](https://react.dev/learn) first, then covers what it doesn't teach.

1. **Describing the UI**: JSX to elements, Components vs elements, Keys & lists, Pure components & StrictMode, Your UI as a tree
2. **Adding Interactivity**: State is a hook's memory, How a render works, Why a component re-renders, State as a snapshot, setState & batching, Immutable updates
3. **Managing State**: Preserving & resetting state, Context
4. **Escape Hatches**: Refs, useEffect timing, Layout effects
5. **Performance**: Memoization
6. **Fiber**: The Fiber tree, Render vs commit phase, Scheduling
7. **Concurrent React**: Transitions, Suspense
8. **Server**: Server Components, Hydration

JSX to elements, Components vs elements, How a render works and setState & batching are playable today; the rest are on the way.

## Keyboard

| Key | Action |
| --- | --- |
| `←` `→` | Previous / next Step |
| `Space` | Play / pause |
| `R` | Replay the current Step |
| `Ctrl K` / `⌘ K` | Search lessons |

## Development

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm check   # lint, typecheck, test, build
```

Built with Next.js, Tailwind CSS and shadcn/ui. There are no accounts.

## License

MIT
