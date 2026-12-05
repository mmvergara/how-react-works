"use client"

import { Toaster } from "./toaster"

export function CourseShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:min-h-0">
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>

      <Toaster />
    </div>
  )
}
