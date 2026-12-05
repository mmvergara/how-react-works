import type { MetadataRoute } from "next"

import { playableLessons, stepHref } from "@/lib/course/course"
import { absoluteUrl } from "@/lib/seo"

/** The home page plus each playable Lesson's canonical URL (its first Step). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...playableLessons().map((lesson) => ({
      url: absoluteUrl(stepHref(lesson.slug, 1)),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ]
}
