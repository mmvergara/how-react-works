import { ArrowRightIcon, LockIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { GitHubMark, LogoMark, Wordmark } from "@/components/shell/logo"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { COURSE, formatModuleNumber, playableLessons, stepHref } from "@/lib/course/course"
import { homeJsonLd, jsonLdScript } from "@/lib/seo"
import { SITE } from "@/lib/site"
import lessonDark from "@/public/screens/lesson-dark.png"
import lessonLight from "@/public/screens/lesson-light.png"

const lessons = playableLessons()
const firstLessonHref = stepHref(lessons[0].slug, 1)
const totalMinutes = lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)
const totalSteps = lessons.reduce((sum, lesson) => sum + lesson.steps.length, 0)
const minMinutes = Math.min(...lessons.map((lesson) => lesson.minutes))
const maxMinutes = Math.max(...lessons.map((lesson) => lesson.minutes))
const lockedEntries = COURSE.flatMap((group) => group.lessons.filter((entry) => !entry.lesson))
const upcomingModules = COURSE.filter((group) => group.lessons.every((entry) => !entry.lesson))

const PANELS = [
  {
    label: "The Stage",
    title: "Watch React work",
    body: "Components, elements, Fibers and DOM nodes are drawn as boxes. Each Step animates exactly what React does next, so you see the render, the diff and the commit happen.",
  },
  {
    label: "The Step guide",
    title: "Read one idea at a time",
    body: "A short explanation sits beside every animation, with a list of what changed and the gotchas worth remembering. Press Play to let it run, or step through at your own pace.",
  },
  {
    label: "The Code panel",
    title: "See the line that caused it",
    body: "The component's code stays on screen and highlights the lines behind the current Step, so the animation always maps back to code you'd write.",
  },
]

const FAQ = [
  {
    q: "Is How React Works free?",
    a: `Yes. Every Lesson is free with no account, and the whole site is open source under the MIT license on GitHub.`,
  },
  {
    q: "Do I need to know React already?",
    a: "You should be comfortable writing components with JSX and useState. The Lessons explain what React does underneath the code you already write, not the basics of the API.",
  },
  {
    q: "How accurate are the animations?",
    a: "Each Lesson lists the react.dev pages its facts are checked against, linked at the end so you can read the official explanation next.",
  },
  {
    q: "How long does the course take?",
    a: `About ${totalMinutes} minutes for the ${lessons.length} Lessons available today. Each Lesson takes ${minMinutes} to ${maxMinutes} minutes, split into ${totalSteps} short Steps in total.`,
  },
  {
    q: "What's coming next?",
    a: `${lockedEntries.length} more Lessons are planned, including ${upcomingModules.map((group) => group.title).join(", ")}: ${lockedEntries.map((entry) => entry.title).join(", ")}.`,
  },
  {
    q: "Does it work on a phone?",
    a: "Yes. On small screens the Stage zooms in on the part of the animation the current Step is about, and you can pan and zoom to see the rest.",
  },
]

const ICON_BUTTON =
  "grid size-14 place-items-center border-l border-border text-muted-foreground transition-colors hover:bg-surface-2 hover:text-heading"

export default function Home() {
  return (
    <div className="min-h-dvh bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(homeJsonLd()) }}
      />

      <header className="sticky top-0 z-10 border-b border-border bg-surface-1/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-stretch">
          <Link href="/" className="flex items-center gap-2.5 px-4 transition-colors hover:bg-surface-2">
            <LogoMark className="size-7" />
            <Wordmark className="text-[15.5px]" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-stretch">
            <Link
              href="#course"
              className="hidden items-center px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-heading sm:flex"
            >
              Course
            </Link>
            <Link
              href="#faq"
              className="hidden items-center px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-heading sm:flex"
            >
              FAQ
            </Link>
            <ThemeToggle className={ICON_BUTTON} />
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Source on GitHub"
              title="Source on GitHub"
              className={ICON_BUTTON}
            >
              <GitHubMark />
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-16 pb-14 sm:pt-24">
          <p className="font-mono text-[12px] tracking-[0.14em] text-primary uppercase">
            Free · {lessons.length} animated Lessons · Open source
          </p>
          <h1 className="mt-4 max-w-3xl font-heading text-4xl leading-[1.08] font-bold tracking-tight text-balance text-heading sm:text-6xl">
            {SITE.tagline}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-pretty">
            Animated, step-by-step lessons that show what React actually does when you write JSX, call
            setState or add an effect. Watch the render, the diff and the commit happen, with the code
            beside every Step.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={firstLessonHref}
              className="inline-flex items-center gap-2 bg-primary px-5 py-3 font-semibold text-primary-foreground shadow-[4px_4px_0_var(--hard-shadow)] transition-colors hover:bg-primary-hover"
            >
              Start the course
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-border bg-surface-1 px-5 py-3 font-semibold text-heading transition-colors hover:bg-surface-2"
            >
              <GitHubMark />
              View on GitHub
            </a>
          </div>

          <figure className="mt-14 border border-line bg-surface-1 shadow-[8px_8px_0_var(--hard-shadow)]">
            <Image
              src={lessonLight}
              alt="The “How a render works” Lesson: the Step guide on the left, an animated Stage showing a component, its element tree and the real DOM, and the highlighted code below."
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="block h-auto w-full dark:hidden"
            />
            <Image
              src={lessonDark}
              alt="The “How a render works” Lesson in dark mode: the Step guide, the animated Stage and the highlighted code."
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="hidden h-auto w-full dark:block"
            />
          </figure>
        </section>

        <section aria-labelledby="how-heading" className="border-y border-border bg-surface-1">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 id="how-heading" className="font-heading text-3xl font-bold tracking-tight text-heading">
              How a Lesson works
            </h2>
            <p className="mt-3 max-w-2xl text-pretty">
              Every Lesson is a short run of Steps. Each Step pairs one idea with one animation and the
              code that triggers it.
            </p>
            <ol className="mt-10 grid gap-px border border-border bg-border md:grid-cols-3">
              {PANELS.map((panel, index) => (
                <li key={panel.label} className="bg-surface-1 p-6">
                  <p className="font-mono text-[11px] tracking-[0.12em] text-primary uppercase">
                    {formatModuleNumber(index + 1)} · {panel.label}
                  </p>
                  <h3 className="mt-3 font-heading text-xl font-semibold text-heading">{panel.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed">{panel.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="course" aria-labelledby="course-heading" className="mx-auto max-w-6xl scroll-mt-14 px-5 py-16">
          <h2 id="course-heading" className="font-heading text-3xl font-bold tracking-tight text-heading">
            The course
          </h2>
          <p className="mt-3 max-w-2xl text-pretty">
            {COURSE.length} Modules that follow react.dev&rsquo;s order, from describing the UI to what
            happens on the server. {lessons.length} Lessons are ready to play, about {totalMinutes} minutes
            in total.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COURSE.map((group) => (
              <section key={group.number} aria-labelledby={`module-${group.number}`} className="border border-border bg-surface-1">
                <h3
                  id={`module-${group.number}`}
                  className="flex items-baseline gap-2 border-b border-border px-4 py-3 font-heading text-[15px] font-semibold text-heading"
                >
                  <span className="font-mono text-[12px] font-normal text-primary">
                    {formatModuleNumber(group.number)}
                  </span>
                  {group.title}
                </h3>
                <ul className="py-1">
                  {group.lessons.map((entry) =>
                    entry.lesson ? (
                      <li key={entry.slug}>
                        <Link
                          href={stepHref(entry.slug, 1)}
                          className="flex items-baseline justify-between gap-3 px-4 py-2 text-[14.5px] text-heading transition-colors hover:bg-surface-2"
                        >
                          {entry.title}
                          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                            {entry.lesson.minutes} min
                          </span>
                        </Link>
                      </li>
                    ) : (
                      <li
                        key={entry.slug}
                        className="flex items-baseline justify-between gap-3 px-4 py-2 text-[14.5px] text-muted-foreground"
                      >
                        {entry.title}
                        <span className="flex shrink-0 items-center gap-1 font-mono text-[11px]">
                          <LockIcon className="size-3" aria-hidden="true" />
                          Soon
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-14 border-t border-border bg-surface-1">
          <div className="mx-auto max-w-3xl px-5 py-16">
            <h2 id="faq-heading" className="font-heading text-3xl font-bold tracking-tight text-heading">
              Questions
            </h2>
            <div className="mt-8 divide-y divide-border border-y border-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-[17px] font-semibold text-heading [&::-webkit-details-marker]:hidden">
                    <h3>{item.q}</h3>
                    <span aria-hidden="true" className="font-mono text-primary transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="pb-5 leading-relaxed text-pretty">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-heading text-2xl font-bold tracking-tight text-heading">
              Start with {lessons[0].title}. It takes {lessons[0].minutes} minutes.
            </p>
            <Link
              href={firstLessonHref}
              className="inline-flex items-center gap-2 bg-primary px-5 py-3 font-semibold text-primary-foreground shadow-[4px_4px_0_var(--hard-shadow)] transition-colors hover:bg-primary-hover"
            >
              Start the course
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-1">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-muted-foreground">
          <p>
            Facts checked against{" "}
            <a href="https://react.dev" className="text-primary underline-offset-4 hover:underline">
              react.dev
            </a>
            . Not affiliated with Meta or the React team.
          </p>
          <div className="flex gap-5">
            <a href={`${SITE.repoUrl}#readme`} className="hover:text-heading">
              README
            </a>
            <a href={SITE.repoUrl} className="hover:text-heading">
              GitHub
            </a>
            <a href={`${SITE.repoUrl}/blob/main/LICENSE`} className="hover:text-heading">
              MIT License
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
