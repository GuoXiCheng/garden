import { strict as assert } from "node:assert"
import { test } from "node:test"
import { contentGraphSlugs } from "./ContentGraph"
import type { FilePath, FullSlug } from "../util/path"

test("the graph includes published source files but excludes generated and unlisted pages", () => {
  const sourceFiles = ["note.md", "diagram.canvas", "private.md"] as FilePath[]
  const pages = [
    { slug: "note" as FullSlug, relativePath: "note.md" as FilePath },
    { slug: "diagram" as FullSlug, relativePath: "diagram.canvas" as FilePath },
    { slug: "tags/example" as FullSlug, relativePath: "tags/example.md" as FilePath },
    { slug: "folder/index" as FullSlug, relativePath: "folder/index.md" as FilePath },
    { slug: "private" as FullSlug, relativePath: "private.md" as FilePath, unlisted: true },
  ]
  assert.deepEqual(contentGraphSlugs(sourceFiles, pages), ["note", "diagram"])
})

test("the homepage is excluded without excluding nested index notes", () => {
  const sourceFiles = ["index.md", "folder/index.md"] as FilePath[]
  const pages = [
    { slug: "index" as FullSlug, relativePath: "index.md" as FilePath },
    { slug: "folder/index" as FullSlug, relativePath: "folder/index.md" as FilePath },
  ]
  assert.deepEqual(contentGraphSlugs(sourceFiles, pages), ["folder/index"])
})
