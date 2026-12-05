"use client"

import Link from "next/link"

import { SITE } from "@/lib/site"

import { GitHubMark, LogoMark, Wordmark } from "./logo"
import { ThemeToggle } from "./theme-toggle"

const ICON_BUTTON =
  "grid size-9 place-items-center border-l border-border text-muted-foreground transition-colors hover:bg-surface-2 hover:text-heading"

/** The sidebar's masthead: the course mark on the left, site actions on the right. */
export function SidebarBrand() {
  return (
    <div className="flex h-14 shrink-0 items-stretch border-b border-border">
      <Link
        href="/"
        className="flex min-w-0 flex-1 items-center gap-2.5 px-4 transition-colors hover:bg-surface-2"
      >
        <LogoMark className="size-7" />
        <Wordmark className="truncate text-[15.5px]" />
      </Link>
      <div className="flex items-stretch [&>*]:h-auto [&>*]:w-12">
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
      </div>
    </div>
  )
}
