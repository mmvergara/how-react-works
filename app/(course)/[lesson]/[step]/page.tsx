import { notFound } from "next/navigation"

import { findLesson, playableLessons } from "@/lib/course/course"

export const dynamicParams = false

export function generateStaticParams() {
  return playableLessons().flatMap((lesson) =>
    lesson.steps.map((_, index) => ({ lesson: lesson.slug, step: String(index + 1) }))
  )
}

/** The Lesson layout draws the Step; this page only rejects Steps that don't exist. */
export default async function StepPage({ params }: PageProps<"/[lesson]/[step]">) {
  const { lesson: slug, step } = await params
  const lesson = findLesson(slug)
  const number = Number(step)
  if (!lesson || !Number.isInteger(number) || number < 1 || number > lesson.steps.length) {
    notFound()
  }
  return null
}
