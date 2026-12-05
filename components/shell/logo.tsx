import { cn } from "@/lib/utils"

/** The React atom with a play button for a nucleus: React, animated. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-8 shrink-0 text-heading", className)}
    >
      <g fill="none" stroke="currentColor" strokeWidth="3.5">
        <ellipse cx="32" cy="32" rx="28" ry="10.5" />
        <ellipse cx="32" cy="32" rx="28" ry="10.5" transform="rotate(60 32 32)" />
        <ellipse cx="32" cy="32" rx="28" ry="10.5" transform="rotate(120 32 32)" />
      </g>
      <circle cx="32" cy="32" r="10" fill="#61DAFB" />
      <path d="M29 26.5v11l9-5.5z" fill="#0b0b0b" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-heading text-[17px] font-semibold tracking-tight text-heading",
        className
      )}
    >
      How <span className="text-primary">React</span> Works
    </span>
  )
}

/** GitHub's Invertocat, filled with the current text color. */
export function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-current">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}
