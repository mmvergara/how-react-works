"use client"

import { useEffect, useRef } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  LightbulbIcon,
} from "lucide-react"

import {
  formatModuleNumber,
  sourcesHeading,
  type LessonLocation,
} from "@/lib/course/course"
import type { Change, Lesson, StepKind } from "@/lib/course/types"
import { cn } from "@/lib/utils"

import { RichText } from "./rich-text"

const KIND_LABEL: Record<StepKind, string> = {
  concept: "Concept",
  "under-the-hood": "Under the hood",
  gotcha: "Gotcha",
}

const KIND_STYLE: Record<StepKind, string> = {
  concept: "text-primary",
  "under-the-hood": "text-fuchsia",
  gotcha: "text-warning",
}

const SIGN_STYLE: Record<Change["sign"], string> = {
  "+": "bg-positive/15 text-positive",
  "~": "bg-warning/15 text-warning",
  "-": "bg-destructive/15 text-destructive",
  "=": "bg-surface-3 text-muted-foreground",
}

/**
 * The Lesson read as a numbered outline: every Step is listed, and the current
 * one opens in place to show its explanation.
 */
export function StepGuide({
  lesson,
  location,
  current,
  onSelect,
  onNextLesson,
}: {
  lesson: Lesson
  location: LessonLocation
  current: number
  onSelect: (step: number) => void
  /** Absent on the last playable Lesson. */
  onNextLesson?: () => void
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const total = lesson.steps.length
  const isLast = current === total
  const step = lesson.steps[current - 1]

  // Each Step starts reading from the top of the guide, never scrolling the page.
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 })
  }, [current])

  return (
    <section aria-label="Lesson guide" className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto">
        <header className="border-b border-border px-6 py-3">
          <h1 className="font-heading text-[18px] leading-tight font-semibold tracking-tight text-heading">
            {lesson.title}
          </h1>
          <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
            {lesson.subtitle}
          </p>
          <dl className="mt-1.5 flex items-center gap-3 text-[11.5px] text-muted-foreground tabular-nums">
            <div className="min-w-0 flex-1">
              <dt className="sr-only">Module</dt>
              <dd className="truncate">
                <span className="font-mono text-primary">
                  {formatModuleNumber(location.module.number)}
                </span>{" "}
                {location.module.title}
              </dd>
            </div>
            <div className="shrink-0">
              <dt className="sr-only">Length</dt>
              <dd className="font-mono">{lesson.minutes} min</dd>
            </div>
          </dl>
        </header>

        <nav aria-label="Steps in this lesson">
          <ol
            className="grid"
            style={{ gridTemplateColumns: `repeat(${Math.min(total, 10)}, minmax(0, 1fr))` }}
          >
            {lesson.steps.map((item, index) => {
              const number = index + 1
              const active = number === current
              const past = number < current
              return (
                <li key={number} className="border-r border-b border-border last:border-r-0">
                  <button
                    type="button"
                    onClick={() => onSelect(number)}
                    aria-current={active ? "step" : undefined}
                    aria-label={`Step ${number}: ${item.label}`}
                    title={item.label}
                    className={cn(
                      "grid h-6 w-full place-items-center font-mono text-[11.5px] tabular-nums transition-colors duration-300 outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset",
                      active && "bg-primary font-semibold text-primary-foreground",
                      past && "bg-primary/12 text-primary hover:bg-primary/20",
                      !active && !past && "text-muted-foreground hover:bg-surface-2 hover:text-heading"
                    )}
                  >
                    {number}
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="mt-2 flex items-center gap-3 px-6 text-[12px]">
            <span className="min-w-0 flex-1 truncate text-muted-foreground tabular-nums">
              Step {current} of {total}
              <span className="mx-1.5 text-border">/</span>
              <span className="font-medium text-heading">{step.label}</span>
            </span>
            <span
              className={cn(
                "shrink-0 border border-current/35 px-1.5 py-0.5 font-mono text-[10.5px] tracking-wide uppercase",
                KIND_STYLE[step.kind]
              )}
            >
              {KIND_LABEL[step.kind]}
            </span>
          </div>
        </nav>

        <div
          key={current}
          className="animate-in px-6 pt-3 pb-6 duration-500 fade-in-0 slide-in-from-top-1"
        >
          <h2 className="font-heading text-[21px] leading-snug font-semibold text-heading">
            {step.title}
          </h2>
          <div className="mt-2.5 flex flex-col gap-3 text-[14.5px] leading-[1.65] text-foreground">
            {step.body.map((paragraph, i) => (
              <p key={i}>
                <RichText text={paragraph} />
              </p>
            ))}
          </div>

          {step.goodToKnow && (
            <aside className="mt-4 flex gap-2.5 border border-positive/25 bg-positive/8 p-3.5 text-[13.5px] leading-relaxed">
              <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-positive" />
              <div>
                <span className="font-semibold text-positive">
                  Good to know.{" "}
                </span>
                <RichText text={step.goodToKnow} />
              </div>
            </aside>
          )}

          {step.changes && step.changes.length > 0 && (
            <ul
              aria-label="What changed"
              className="mt-5 flex flex-col border border-border bg-surface-0/60"
            >
              {step.changes.map((change, i) => (
                <li
                  key={i}
                  className="flex animate-in items-center gap-3 border-b border-border px-3 py-2 font-mono text-[12.5px] duration-500 last:border-b-0 fade-in-0 fill-mode-both slide-in-from-left-2"
                  style={{ animationDelay: `${200 + i * 90}ms` }}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center text-[13px] font-bold",
                      SIGN_STYLE[change.sign]
                    )}
                  >
                    {change.sign}
                  </span>
                  {change.text}
                </li>
              ))}
            </ul>
          )}

          {isLast && (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="text-[13px] font-semibold text-heading">
                {sourcesHeading(lesson.sources)}
              </h3>
              <ul className="mt-2 flex flex-col gap-1.5">
                {lesson.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[13.5px] text-primary underline-offset-4 hover:underline"
                    >
                      {source.title}
                      <ArrowUpRightIcon
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <footer className="flex border-t border-border">
        <button
          type="button"
          onClick={() => onSelect(current - 1)}
          disabled={current === 1}
          aria-label="Previous step"
          className="grid size-12 shrink-0 place-items-center rounded-none border-r border-border bg-surface-3 text-primary dark:text-heading transition-colors outline-none hover:bg-surface-3/70 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40"
        >
          <ArrowLeftIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={isLast ? onNextLesson : () => onSelect(current + 1)}
          disabled={isLast && !onNextLesson}
          className={cn(
            "flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-none px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-heading focus-visible:ring-inset",
            isLast
              ? "bg-positive text-surface-0 hover:bg-positive/90"
              : "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
          )}
        >
          {isLast ? (
            <>
              Lesson done
              <CheckIcon className="size-4" strokeWidth={3} />
            </>
          ) : (
            <>
              <span className="truncate">
                Continue to {lesson.steps[current]?.label}
              </span>
              <ArrowRightIcon className="size-4 shrink-0" />
            </>
          )}
        </button>
      </footer>
    </section>
  )
}
