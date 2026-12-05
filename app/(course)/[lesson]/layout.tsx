import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { LessonView } from "@/components/lesson/lesson-view"
import { findLesson, playableLessons } from "@/lib/course/course"
import { highlightCode } from "@/lib/highlight"

export const dynamicParams = false

export function generateStaticParams() {
  return playableLessons().map((lesson) => ({ lesson: lesson.slug }))
}

export async function generateMetadata({ params }: LayoutProps<"/[lesson]">): Promise<Metadata> {
  const { lesson: slug } = await params
  const lesson = findLesson(slug)
  return lesson ? { title: lesson.title, description: lesson.subtitle } : {}
}

export default async function LessonLayout({ children, params }: LayoutProps<"/[lesson]">) {
  const { lesson: slug } = await params
  const lesson = findLesson(slug)
  if (!lesson) {
    notFound()
  }
  const code = await highlightCode(lesson.code)
  return (
    <LessonView slug={slug} code={code}>
      {children}
    </LessonView>
  )
}
