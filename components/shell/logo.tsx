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
