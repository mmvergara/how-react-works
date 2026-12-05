<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# How React Works

Animated, step-by-step lessons on what React does under the hood. Vocabulary lives in `GLOSSARY.md`; decisions live in `docs/adr/`.

## Commands

- `pnpm dev`: start the dev server
- `pnpm test`: run Vitest once
- `pnpm check`: lint, typecheck, test and build

## Where things live

- `lib/course/`: the Course outline (Modules, Lessons) and its types. Lessons without a `lesson` object are Locked.
- `lib/lessons/<slug>/`: one playable Lesson. `lesson.ts` holds the copy, code and Step data; `scene.ts` holds the Stage model and the timeline that orders its Packets.
- `components/scenes/`: draws each Lesson's Stage. Register new Lessons in `registry.tsx`.
- `components/lesson/`: the Lesson screen (Step guide, Stage viewport, Code panel) and playback.
- `components/shell/`: top bar, Contents drawer, finder and toasts.
- `app/page.tsx`: the landing page. Counts, the Module grid and the FAQ answers are derived from `COURSE`, so they update when Lessons are added.
- SEO: `lib/site.ts` (name, URL, description, keywords), `lib/seo.ts` (JSON-LD and `llms.txt`), `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`, and the OG cards in `app/opengraph-image.tsx` and `app/(course)/[lesson]/opengraph-image.tsx` (drawn by `lib/og.tsx` with the Poppins files in `assets/fonts/`).
- `app/(course)/[lesson]/layout.tsx` renders the Lesson so playback survives moving between Steps; the `[step]` page only validates the URL.

## Conventions

- Light (default) and dark themes via `next-themes`; the code panel stays dark in both. Use the tokens in `app/globals.css` (`surface-0..3`, `line`, `hard-shadow`, `code-*`, `primary`, `positive`, `warning`, `fuchsia`, `destructive`) rather than raw colors.
- Stage motion is CSS-only (ADR 0001), sequenced with `animation-delay` from the Lesson's timeline. Follow `docs/motion.md` for how it should feel: new things pop in with `--ease-pop`, nothing appears instantly, and motion is never turned off for reduced-motion settings.
- A Step's `motionMs` must cover its last animation; Play holds each Step for `motionMs` plus reading time.
- Every Step of a Lesson has the canonical URL of its first Step; the sitemap lists only `/` and each Lesson's `/<slug>/1`. Don't add a Google verification meta tag.
- Keep tests light: data invariants and logic (timelines, playback), not markup.

## Keeping SEO assets current

- The sitemap, `llms.txt`, JSON-LD and OG cards are generated from `COURSE` and `lib/site.ts`, so they need no manual updates when Lessons change.
- The landing page screenshots (`public/screens/lesson-light.png`, `lesson-dark.png`) are captured from the "How a render works" Lesson, Step 3, at 1440x900 and 2x scale. When that Lesson's Stage, the Lesson screen layout or the theme tokens change, ask the user whether to recapture them.
- If any other SEO image or asset depends on content that changes, ask the user whether to regenerate it.
- Exception: when the logo changes, update every asset that uses it without asking: `components/shell/logo.tsx`, the copy of the mark in `lib/og.tsx`, `public/brand/*`, `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`, and recapture the landing page screenshots.
