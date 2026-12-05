import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { LessonView } from "@/components/lesson/lesson-view"
import { findLesson, playableLessons, stepHref } from "@/lib/course/course"
import { highlightCode } from "@/lib/highlight"
import { jsonLdScript, lessonJsonLd } from "@/lib/seo"
import { SITE } from "@/lib/site"

export const dynamicParams = false

export function generateStaticParams() {
  return playableLessons().map((lesson) => ({ lesson: lesson.slug }))
}

export async function generateMetadata({ params }: LayoutProps<"/[lesson]">): Promise<Metadata> {
  const { lesson: slug } = await params
  const lesson = findLesson(slug)
  if (!lesson) {
    return {}
  }
  // Every Step of a Lesson shares one canonical URL, its first Step, so search
  // engines index the Lesson once instead of once per Step.
  const canonical = stepHref(slug, 1)
  const title = `${lesson.title}: React under the hood`
  return {
    title: lesson.title,
    description: lesson.subtitle,
    alternates: { canonical },
    openGraph: {
      type: "article",
      siteName: SITE.name,
      locale: "en_US",
      url: canonical,
      title,
      description: lesson.subtitle,
    },
    twitter: { card: "summary_large_image", title, description: lesson.subtitle },
  }
}

export default async function LessonLayout({ children, params }: LayoutProps<"/[lesson]">) {
  const { lesson: slug } = await params
  const lesson = findLesson(slug)
  if (!lesson) {
    notFound()
  }
  const code = await highlightCode(lesson.code)
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(lessonJsonLd(lesson)) }}
      />
      <LessonView slug={slug} code={code}>
        {children}
      </LessonView>
    </>
  )
}
