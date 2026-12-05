import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

/** Poppins (OFL) matches the site's display font; read from disk so builds never fetch fonts. */
async function loadFonts() {
  const dir = join(process.cwd(), "assets/fonts")
  const [bold, medium] = await Promise.all([
    readFile(join(dir, "Poppins-Bold.ttf")),
    readFile(join(dir, "Poppins-Medium.ttf")),
  ])
  return [
    { name: "Poppins", data: bold, weight: 700 as const, style: "normal" as const },
    { name: "Poppins", data: medium, weight: 500 as const, style: "normal" as const },
  ]
}

export const OG_SIZE = { width: 1200, height: 630 }

/** The site's logo mark (React atom with a play nucleus), drawn for the dark social card. */
function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <g fill="none" stroke="#eef4f7" strokeWidth="3.5">
        <ellipse cx="32" cy="32" rx="28" ry="10.5" />
        <ellipse cx="32" cy="32" rx="28" ry="10.5" transform="rotate(60 32 32)" />
        <ellipse cx="32" cy="32" rx="28" ry="10.5" transform="rotate(120 32 32)" />
      </g>
      <circle cx="32" cy="32" r="10" fill="#61DAFB" />
      <path d="M29 26.5v11l9-5.5z" fill="#0b0b0b" />
    </svg>
  )
}

/** A 1200x630 social card in the dark theme: wordmark, eyebrow, title and one line of copy. */
export async function ogCard({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string
  title: string
  subtitle: string
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#0a1016",
          backgroundImage:
            "linear-gradient(to right, rgba(97,218,251,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(97,218,251,0.07) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          color: "#bccad4",
          fontFamily: "Poppins",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark size={64} />
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: "#eef4f7" }}>
            How&nbsp;<span style={{ color: "#61dafb" }}>React</span>&nbsp;Works
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#61dafb",
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 28 ? 66 : 78,
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#eef4f7",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, maxWidth: 960 }}>
            {subtitle}
          </div>
        </div>

        <div style={{ display: "flex", height: 8, width: 160, backgroundColor: "#61dafb" }} />
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() }
  )
}
