"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ChevronRightIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
  LockIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import { COURSE, formatModuleNumber, stepHref } from "@/lib/course/course"
import type { LessonEntry, Module } from "@/lib/course/types"
import { showToast } from "@/lib/toast"
import { cn } from "@/lib/utils"

export function announceLocked(entry: LessonEntry) {
  showToast("Coming soon", `“${entry.title}” is still being written.`)
}

function matches(entry: LessonEntry, module: Module, query: string) {
  const haystack =
    `${entry.title} ${entry.summary} ${module.title}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function CourseRail({
  currentSlug,
  onNavigate,
}: {
  currentSlug?: string
  onNavigate?: () => void
}) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<Set<number>>(() => {
    const current = COURSE.find((module) =>
      module.lessons.some((entry) => entry.slug === currentSlug)
    )
    return new Set([current?.number ?? 1])
  })

  const needle = query.trim()
  const groups = COURSE.map((module) => ({
    module,
    lessons: needle
      ? module.lessons.filter((entry) => matches(entry, module, needle))
      : module.lessons,
  })).filter((group) => group.lessons.length > 0)

  function toggle(number: number) {
    setOpen((previous) => {
      const next = new Set(previous)
      if (next.has(number)) {
        next.delete(number)
      } else {
        next.add(number)
      }
      return next
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border p-2">
        <label className="flex items-center gap-2 border border-border bg-surface-0 px-2 py-1.5 focus-within:border-primary/50">
          <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons…"
            aria-label="Search lessons"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-heading outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="grid size-4 shrink-0 place-items-center text-muted-foreground transition-colors hover:text-heading"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      <nav
        aria-label="Course"
        className="min-h-0 flex-1 overflow-y-auto px-2 py-3"
      >
        {needle && groups.length === 0 && (
          <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">
            No lessons match “{needle}”.
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {groups.map(({ module, lessons }) => {
            const expanded = needle ? true : open.has(module.number)
            const Icon = expanded ? FolderOpenIcon : FolderIcon
            return (
              <li key={module.number}>
                <button
                  type="button"
                  onClick={() => toggle(module.number)}
                  aria-expanded={expanded}
                  disabled={Boolean(needle)}
                  className="group flex w-full items-center gap-2 rounded-none px-2 py-2 text-left text-[13px] transition-colors hover:bg-surface-2"
                >
                  <ChevronRightIcon
                    className={cn(
                      "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out-soft",
                      expanded && "rotate-90"
                    )}
                  />
                  <Icon className="size-4 shrink-0 fill-primary/25 text-primary" />
                  <span className="min-w-0 flex-1 truncate font-medium text-heading">
                    <span className="font-mono text-muted-foreground">
                      {formatModuleNumber(module.number)}.
                    </span>{" "}
                    {module.title}
                  </span>
                </button>

                <div
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out-soft",
                    expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
                >
                  <ul
                    className="ml-[22px] min-h-0 overflow-hidden border-l border-border pl-2"
                    inert={!expanded}
                  >
                    {lessons.map((entry) => (
                      <RailLesson
                        key={entry.slug}
                        entry={entry}
                        current={entry.slug === currentSlug}
                        onNavigate={onNavigate}
                      />
                    ))}
                  </ul>
                </div>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

function RailLesson({
  entry,
  current,
  onNavigate,
}: {
  entry: LessonEntry
  current: boolean
  onNavigate?: () => void
}) {
  const base =
    "my-0.5 flex w-full items-center gap-2 rounded-none px-2 py-1.5 text-left text-[13px] transition-colors"

  if (!entry.lesson) {
    return (
      <li>
        <button
          type="button"
          onClick={() => announceLocked(entry)}
          aria-label={`${entry.title} (coming soon)`}
          className={cn(base, "text-muted-foreground/70 hover:bg-surface-2")}
        >
          <LockIcon className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{entry.title}</span>
          <span className="border border-border px-1.5 py-px font-mono text-[10px] tracking-wide uppercase">
            soon
          </span>
        </button>
      </li>
    )
  }

  return (
    <li>
      <Link
        href={stepHref(entry.slug, 1)}
        onClick={onNavigate}
        aria-current={current ? "page" : undefined}
        className={cn(
          base,
          current
            ? "border border-primary/35 bg-primary/10 font-medium text-heading"
            : "border border-transparent text-foreground hover:bg-surface-2"
        )}
      >
        <FileTextIcon
          className={cn(
            "size-3.5 shrink-0",
            current ? "text-primary" : "text-muted-foreground"
          )}
        />
        <span className="min-w-0 flex-1 truncate">{entry.title}</span>
      </Link>
    </li>
  )
}
