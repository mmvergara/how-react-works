"use client"

import { useEffect, useRef } from "react"
import { FileCode2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

export type CodeToken = { content: string; color?: string }

export function CodePanel({
  file,
  lines,
  highlight,
  renderTag,
}: {
  file: string
  lines: CodeToken[][]
  highlight: number[]
  renderTag?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const first = highlight.length ? Math.min(...highlight) : undefined

  useEffect(() => {
    const container = scrollRef.current
    if (first === undefined || !container) {
      return
    }
    // Scroll only this panel, never the page, so the first lit line is in view.
    const line = container.querySelector<HTMLElement>(`[data-line="${first}"]`)
    if (!line) {
      return
    }
    const top = line.offsetTop
    const visible =
      top >= container.scrollTop &&
      top + line.offsetHeight <= container.scrollTop + container.clientHeight
    if (!visible) {
      container.scrollTo({ top: Math.max(0, top - 24), behavior: "smooth" })
    }
  }, [first])

  return (
    <section
      aria-label="Component code"
      className="code-surface flex h-full min-h-0 flex-1 flex-col overflow-hidden border-t border-code-border bg-code-bg"
    >
      <header className="flex items-center gap-2 border-b border-code-border bg-code-header px-4 py-2.5">
        <FileCode2Icon className="size-4 text-code-accent" />
        <span className="font-mono text-[13px] font-medium text-code-heading">
          {file}
        </span>
        {renderTag && (
          <span
            key={renderTag}
            className="ml-auto animate-in bg-code-accent/15 px-2 py-0.5 font-mono text-[11px] font-medium text-code-accent duration-500 fade-in-0 zoom-in-90"
          >
            {renderTag}
          </span>
        )}
      </header>
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-auto py-2"
      >
        <pre className="font-mono text-[12px] leading-[19px]">
          <code>
            {lines.map((tokens, index) => {
              const number = index + 1
              const lit = highlight.includes(number)
              return (
                <div
                  key={number}
                  data-line={number}
                  data-highlighted={lit || undefined}
                  className={cn(
                    "flex border-l-2 pr-4 transition-[background-color,border-color,opacity] duration-300",
                    lit
                      ? "border-code-accent bg-code-accent/10"
                      : "border-transparent",
                    highlight.length > 0 && !lit && "opacity-45"
                  )}
                >
                  <span className="w-9 shrink-0 pr-3 text-right text-code-muted select-none">
                    {number}
                  </span>
                  <span className="whitespace-pre">
                    {tokens.length === 0
                      ? " "
                      : tokens.map((token, i) => (
                          <span key={i} style={{ color: token.color }}>
                            {token.content}
                          </span>
                        ))}
                  </span>
                </div>
              )
            })}
          </code>
        </pre>
      </div>
    </section>
  )
}
