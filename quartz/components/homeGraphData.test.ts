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
