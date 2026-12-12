import { strict as assert } from "node:assert"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { runInNewContext } from "node:vm"
import { eligibleCards } from "./index.js"

test("only published, unencrypted Markdown source files tagged decks are eligible", () => {
  const paths = [
    "note.md",
    "folder/note.md",
    "index.md",
    "folder/index.md",
    "private.md",
    "locked.md",
    "drawing.canvas",
  ]
  const files = paths.map((relativePath) => ({
    slug: relativePath.replace(/\.\w+$/, ""),
    relativePath,
    frontmatter: {
      tags:
        relativePath === "note.md" ||
        relativePath === "index.md" ||
        relativePath === "folder/index.md"
          ? ["decks"]
          : [],
    },
    unlisted: relativePath === "private.md",
    encrypted: relativePath === "locked.md",
  }))
  files.push({ slug: "virtual", relativePath: "virtual.md", frontmatter: { tags: ["decks"] } })
  assert.deepEqual(eligibleCards(paths, files), [
    { slug: "note", name: "note" },
    { slug: "index", name: "index" },
    { slug: "folder/index", name: "index" },
  ])
})

function flashcardsHarness(cardCount, failAnswer = false) {
  class Element {
    listeners = new Map()
    hidden = false
    disabled = false
    textContent = ""
    dataset = {}
    isConnected = true
    addEventListener(type, handler) {
      this.listeners.set(type, handler)
    }
    removeEventListener(type) {
      this.listeners.delete(type)
    }
    focus() {}
    click() {
      if (!this.disabled) this.listeners.get("click")?.({ target: this })
    }
    replaceChildren() {}
    showModal() {
      this.open = true
    }
    close() {
      this.open = false
    }
  }
  const cards = Array.from({ length: cardCount }, (_, i) => ({
    slug: `note${i}`,
    name: `Note ${i}`,
  }))
  const selectors = [
    ".flashcards-dialog",
    ".flashcards-open",
    ".flashcards-close",
    ".flashcards-content",
    ".flashcards-title",
    ".flashcards-status",
    ".flashcards-answer",
    ".flashcards-action",
  ]
  const elements = Object.fromEntries(selectors.map((name) => [name, new Element()]))
  for (const [selector, element] of Object.entries(elements)) {
    element.closest = (query) =>
      selector === ".flashcards-close" && query.includes("button:not") ? element : null
  }
  const container = new Element()
  container.dataset = { cards: JSON.stringify(cards) }
  container.querySelector = (selector) => elements[selector]
  const document = new Element()
  document.querySelector = () => container
  const article = { querySelectorAll: () => [] }
  const fetch = async (url) =>
    String(url).endsWith("contentIndex.json")
      ? { ok: true, json: async () => Object.fromEntries(cards.map((card) => [card.slug, {}])) }
      : failAnswer
        ? { ok: false, status: 500 }
        : { ok: true, text: async () => "<article></article>" }
  runInNewContext(readFileSync(new URL("./flashcards.inline.js", import.meta.url), "utf8"), {
    document,
    window: { quartzStaticUrl: "https://example.com/static/", addCleanup() {} },
    fetch,
    URL,
    AbortController,
    DOMParser: class {
      parseFromString() {
        return { querySelector: () => article }
      }
    },
    console: { error() {} },
  })
  document.listeners.get("nav")()
  const settle = () => new Promise((resolve) => setImmediate(resolve))
  const pressSpace = (target = elements[".flashcards-action"], repeat = false) => {
    let prevented = false
    document.listeners.get("keydown")({
      key: " ",
      repeat,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      target,
      preventDefault() {
        prevented = true
      },
      stopPropagation() {},
    })
    return prevented
  }
  return { elements, settle, pressSpace }
}

test("Space reveals the answer, then advances to the next card", async () => {
  const { elements, settle, pressSpace } = flashcardsHarness(2)
  elements[".flashcards-open"].click()
  await settle()
  const action = elements[".flashcards-action"]
  const first = elements[".flashcards-title"].textContent
  assert.equal(action.textContent, "显示答案")
  assert.equal(pressSpace(), true)
  await settle()
  assert.equal(action.textContent, "下一张")
  assert.equal(elements[".flashcards-answer"].hidden, false)
  assert.equal(pressSpace(), true)
  assert.equal(action.textContent, "显示答案")
  assert.equal(elements[".flashcards-answer"].hidden, true)
  assert.notEqual(elements[".flashcards-title"].textContent, first)
})

test("Space does not repeat or activate the flashcard from another button", async () => {
  const { elements, settle, pressSpace } = flashcardsHarness(2)
  elements[".flashcards-open"].click()
  await settle()
  const title = elements[".flashcards-title"].textContent
  assert.equal(pressSpace(elements[".flashcards-close"]), false)
  assert.equal(pressSpace(elements[".flashcards-action"], true), false)
  assert.equal(elements[".flashcards-title"].textContent, title)
})

test("a failed answer can be retried, and a single card has no next card", async () => {
  const failed = flashcardsHarness(1, true)
  failed.elements[".flashcards-open"].click()
  await failed.settle()
  failed.elements[".flashcards-action"].click()
  await failed.settle()
  assert.equal(failed.elements[".flashcards-action"].textContent, "显示答案")
  assert.equal(failed.elements[".flashcards-action"].disabled, false)
  assert.match(failed.elements[".flashcards-status"].textContent, /加载失败/)

  const single = flashcardsHarness(1)
  single.elements[".flashcards-open"].click()
  await single.settle()
  single.elements[".flashcards-action"].click()
  await single.settle()
  assert.equal(single.elements[".flashcards-action"].textContent, "下一张")
  assert.equal(single.elements[".flashcards-action"].disabled, true)
})
