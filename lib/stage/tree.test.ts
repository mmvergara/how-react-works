import { describe, expect, it } from "vitest"

import { enteringNodes, layoutTree, type TreeNode } from "./tree"

const node = (id: string, ...children: TreeNode[]): TreeNode => ({
  id,
  label: id,
  children,
})

const SIZE = { width: 600, height: 300 }

describe("layoutTree", () => {
  const layout = layoutTree(node("a", node("b"), node("c", node("d"), node("e"))), SIZE)
  const at = (id: string) => layout.nodes.find((item) => item.id === id)!

  it("lists nodes in walk order", () => {
    expect(layout.nodes.map((item) => item.id)).toEqual(["a", "b", "c", "d", "e"])
  })

  it("gives each leaf its own column and centres parents over their children", () => {
    expect([at("b").x, at("d").x, at("e").x]).toEqual([100, 300, 500])
    expect(at("c").x).toBe(400)
    expect(at("a").x).toBe(250)
  })

  it("places each depth on its own row", () => {
    expect(at("a").y).toBeLessThan(at("b").y)
    expect(at("b").y).toBe(at("c").y)
    expect(at("d").y).toBe(300 - at("a").y)
  })

  it("joins every child to its parent", () => {
    expect(layout.edges.map((edge) => `${edge.from.id}>${edge.to.id}`)).toEqual([
      "a>b",
      "a>c",
      "c>d",
      "c>e",
    ])
  })
})

describe("enteringNodes", () => {
  const before = layoutTree(node("a", node("b"), node("c")), SIZE)

  it("builds every node when there was no tree before", () => {
    expect([...enteringNodes(before)]).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 2],
    ])
  })

  it("builds only the new node when the others stay put", () => {
    const after = layoutTree(node("a", node("b"), node("d")), SIZE)
    expect([...enteringNodes(after, before)]).toEqual([["d", 0]])
  })

  it("rebuilds the whole tree when a carried node would move", () => {
    const after = layoutTree(node("a", node("b"), node("c"), node("d")), SIZE)
    expect(enteringNodes(after, before).size).toBe(4)
  })
})
