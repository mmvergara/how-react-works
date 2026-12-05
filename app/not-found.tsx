import Link from "next/link"

import { LogoMark } from "@/components/shell/logo"

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <LogoMark className="size-12" />
        <p className="font-mono text-[12px] tracking-widest text-muted-foreground uppercase">404</p>
        <h1 className="font-heading text-2xl font-semibold text-heading">This step doesn&apos;t exist</h1>
        <p className="text-muted-foreground">
          The link may be old, or the lesson has fewer steps than the URL asks for.
        </p>
        <Link
          href="/"
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          Back to the course
        </Link>
      </div>
    </main>
  )
}
