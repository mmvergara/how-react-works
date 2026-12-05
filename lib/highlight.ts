import "server-only"

import { codeToTokensBase } from "shiki"

import type { CodeToken } from "@/components/lesson/code-panel"

/** Syntax-highlights Lesson code at build time into plain colored tokens. */
export async function highlightCode(code: string): Promise<CodeToken[][]> {
  const lines = await codeToTokensBase(code, { lang: "jsx", theme: "github-dark-default" })
  return lines.map((tokens) => tokens.map((token) => ({ content: token.content, color: token.color })))
}
