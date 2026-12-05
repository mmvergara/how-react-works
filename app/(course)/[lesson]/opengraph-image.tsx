import { findLesson, formatModuleNumber, locateLesson, playableLessons } from "@/lib/course/course"
import { ogCard, OG_SIZE } from "@/lib/og"

export const alt = "An animated lesson from How React Works"
export const size = OG_SIZE
export const contentType = "image/png"

export function generateStaticParams() {
  return playableLessons().map((lesson) => ({ lesson: lesson.slug }))
}

export default async function Image({ params }: { params: Promise<{ lesson: string }> }) {
  const { lesson: slug } = await params
  const lesson = findLesson(slug)
  const location = locateLesson(slug)
  return ogCard({
    eyebrow: location
      ? `Module ${formatModuleNumber(location.module.number)} · ${location.module.title}`
      : "Lesson",
    title: lesson?.title ?? "How React Works",
    subtitle: lesson?.subtitle ?? "",
  })
}
