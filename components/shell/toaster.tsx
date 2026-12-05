"use client"

import { LockIcon } from "lucide-react"

import { useToasts } from "@/lib/toast"

export function Toaster() {
  const toasts = useToasts()
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="flex animate-in items-center gap-3 border border-border bg-surface-1 px-4 py-3 text-sm shadow-[0_10px_24px_-8px_rgb(0_0_0/0.3)] duration-300 fade-in-0 slide-in-from-bottom-3"
        >
          <LockIcon className="size-4 text-warning" />
          <div>
            <p className="font-medium text-heading">{toast.title}</p>
            {toast.description && <p className="text-muted-foreground">{toast.description}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}
