import { redirect } from "next/navigation"

import { playableLessons, stepHref } from "@/lib/course/course"

/** The home page opens the Course at its first playable Lesson. */
export default function Home() {
  redirect(stepHref(playableLessons()[0].slug, 1))
}
