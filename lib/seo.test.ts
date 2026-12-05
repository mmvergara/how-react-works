import { describe, expect, it } from "vitest"

import sitemap from "@/app/sitemap"
import { playableLessons } from "@/lib/course/course"
import { homeJsonLd, jsonLdScript, llmsTxt } from "@/lib/seo"
import { SITE } from "@/lib/site"

describe("SEO data", () => {
  it("lists the home page and each playable Lesson's first Step, once each", () => {
    const urls = sitemap().map((entry) => entry.url)
    expect(urls[0]).toBe(`${SITE.url}/`)
    expect(urls).toHaveLength(playableLessons().length + 1)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls.slice(1).every((url) => url.endsWith("/1"))).toBe(true)
  })

  it("links every playable Lesson from llms.txt", () => {
    const text = llmsTxt()
    for (const lesson of playableLessons()) {
      expect(text).toContain(`${SITE.url}/${lesson.slug}/1`)
    }
  })

  it("puts every playable Lesson in the Course structured data", () => {
    const course = homeJsonLd()["@graph"].find((node) => node["@type"] === "Course")
    expect(course?.hasPart).toHaveLength(playableLessons().length)
  })

  it("escapes markup so JSON-LD can't close its script tag", () => {
    expect(jsonLdScript({ text: "</script>" })).not.toContain("</script>")
  })
})
