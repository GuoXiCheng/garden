import { strict as assert } from "node:assert"
import { test } from "node:test"
import { homeGraphData } from "./homeGraphData"
import type { ContentDetails } from "../plugins/types"
import type { FilePath, FullSlug, SimpleSlug } from "../util/path"

function page(slug: string, title: string, links: string[]): ContentDetails {
  return {
    slug: slug as FullSlug,
    filePath: `${slug}.md` as FilePath,
    title,
    links: links as SimpleSlug[],
    tags: [],
    content: "",
  }
}

test("home graph shows source titles and only links between included pages", () => {
  const index = {
    note: page("note", "Note title", ["folder/", "generated", "note"]),
    "folder/index": page("folder/index", "Folder note", []),
    generated: page("generated", "Generated", []),
  }
  assert.deepEqual(homeGraphData(index, new Set(["note", "folder/index"])), {
    nodes: [
      { id: "note", title: "Note title" },
      { id: "folder/index", title: "Folder note" },
    ],
    links: [{ source: "note", target: "folder/index" }],
  })
})

test("local graph includes the connected component in both directions, but not unrelated pages", () => {
  const index = {
    current: page("current", "Current", ["outgoing"]),
    incoming: page("incoming", "Incoming", ["current"]),
    outgoing: page("outgoing", "Outgoing", ["deeper"]),
    deeper: page("deeper", "Deeper", ["deepest"]),
    deepest: page("deepest", "Deepest", []),
    furtherIncoming: page("furtherIncoming", "Further incoming", ["incoming"]),
    unrelated: page("unrelated", "Unrelated", []),
  }
  const slugs = new Set(Object.keys(index))
  const graph = homeGraphData(index, slugs, "current")
  assert.deepEqual(
    graph.nodes.map((node) => node.id),
    ["current", "incoming", "outgoing", "deeper", "deepest", "furtherIncoming"],
  )
  assert.deepEqual(graph.links, [
    { source: "current", target: "outgoing" },
    { source: "incoming", target: "current" },
    { source: "outgoing", target: "deeper" },
    { source: "deeper", target: "deepest" },
    { source: "furtherIncoming", target: "incoming" },
  ])
  assert.deepEqual(homeGraphData(index, slugs, "missing"), { nodes: [], links: [] })
})

test("local graph resolves folder index slugs and keeps isolated notes", () => {
  const index = { "folder/index": page("folder/index", "Folder", []) }
  assert.deepEqual(homeGraphData(index, new Set(["folder/index"]), "folder/index"), {
    nodes: [{ id: "folder/index", title: "Folder" }],
    links: [],
  })
})
