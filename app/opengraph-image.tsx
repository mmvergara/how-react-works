import { ogCard, OG_SIZE } from "@/lib/og"
import { SITE } from "@/lib/site"

export const alt = `${SITE.name}: animated, step-by-step lessons on React internals`
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
  return ogCard({
    eyebrow: "Free animated course",
    title: SITE.tagline,
    subtitle: "Rendering, reconciliation, state, hooks and effects, one animated step at a time.",
  })
}
