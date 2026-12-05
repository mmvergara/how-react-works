import type { Metadata } from "next"
import { JetBrains_Mono, Noto_Sans, Poppins } from "next/font/google"

import "./globals.css"
import { cn } from "@/lib/utils"
import { ThemeProvider } from "next-themes"

const body = Noto_Sans({ subsets: ["latin"], variable: "--font-body" })
const display = Poppins({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
})
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code" })

export const metadata: Metadata = {
  title: {
    default: "How React Works",
    template: "%s · How React Works",
  },
  description:
    "Animated, step-by-step lessons on what React does under the hood: rendering, reconciliation, Fiber, hooks and more.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={cn(body.variable, display.variable, code.variable)}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
