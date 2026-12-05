import { COURSE, playableLessons, stepHref } from "@/lib/course/course"
import type { Lesson } from "@/lib/course/types"
import { SITE } from "@/lib/site"

export function absoluteUrl(path: string): string {
  return new URL(path, SITE.url).toString()
}

const AUTHOR = { "@type": "Person", name: SITE.author.name, url: SITE.author.url }

/** Structured data for the home page: the site, the course it teaches, and its source code. */
export function homeJsonLd() {
  const lessons = playableLessons()
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        name: SITE.name,
        url: absoluteUrl("/"),
        description: SITE.description,
        inLanguage: "en",
        author: AUTHOR,
      },
      {
        "@type": "Course",
        "@id": absoluteUrl("/#course"),
        name: SITE.name,
        description: SITE.description,
        url: absoluteUrl("/"),
        inLanguage: "en",
        isAccessibleForFree: true,
        educationalLevel: "Intermediate",
        teaches: COURSE.map((group) => group.title),
        provider: AUTHOR,
        hasPart: lessons.map((lesson) => ({
          "@type": "LearningResource",
          name: lesson.title,
          description: lesson.subtitle,
          url: absoluteUrl(stepHref(lesson.slug, 1)),
          timeRequired: `PT${lesson.minutes}M`,
        })),
      },
      {
        "@type": "SoftwareSourceCode",
        "@id": absoluteUrl("/#source"),
        name: SITE.name,
        codeRepository: SITE.repoUrl,
        programmingLanguage: ["TypeScript", "React"],
        license: "https://opensource.org/licenses/MIT",
        author: AUTHOR,
      },
    ],
  }
}

export function lessonJsonLd(lesson: Lesson) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.subtitle,
    url: absoluteUrl(stepHref(lesson.slug, 1)),
    inLanguage: "en",
    isAccessibleForFree: true,
    learningResourceType: "Interactive animation",
    timeRequired: `PT${lesson.minutes}M`,
    author: AUTHOR,
    isPartOf: { "@id": absoluteUrl("/#course") },
    citation: lesson.sources.map((source) => source.url),
  }
}

/** JSON-LD is embedded raw, so close any `</script>` a string could contain. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

/** A plain-text map of the site for AI assistants, built from the Course outline. */
export function llmsTxt(): string {
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "Each Lesson is a short sequence of Steps. Every Step animates what React does (on a Stage of boxes and arrows) next to the code that causes it, and cites the react.dev page its facts come from.",
    "",
  ]
  for (const group of COURSE) {
    lines.push(`## ${group.title}`, "")
    for (const entry of group.lessons) {
      lines.push(
        entry.lesson
          ? `- [${entry.title}](${absoluteUrl(stepHref(entry.slug, 1))}): ${entry.lesson.subtitle}`
          : `- ${entry.title} (coming soon): ${entry.summary}`
      )
    }
    lines.push("")
  }
  lines.push("## Optional", "", `- [Source code on GitHub](${SITE.repoUrl})`, "")
  return lines.join("\n")
}
