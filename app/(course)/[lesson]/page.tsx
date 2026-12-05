import { redirect } from "next/navigation"

import { stepHref } from "@/lib/course/course"

export default async function LessonIndex({ params }: PageProps<"/[lesson]">) {
  const { lesson } = await params
  redirect(stepHref(lesson, 1))
}
