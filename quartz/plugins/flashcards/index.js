import { readFileSync } from "node:fs"
import { h } from "preact"

const script = readFileSync(new URL("./flashcards.inline.js", import.meta.url), "utf8")
const css = readFileSync(new URL("./flashcards.css", import.meta.url), "utf8")

export function eligibleCards(sourceFiles, allFiles) {
  const sources = new Set(sourceFiles)
  return allFiles.flatMap((file) => {
    const path = file.relativePath
    if (
      !file.slug ||
      !path ||
      !sources.has(path) ||
      !/\.md$/i.test(path) ||
      !Array.isArray(file.frontmatter?.tags) ||
      !file.frontmatter.tags.includes("decks") ||
      file.unlisted === true ||
      file.encrypted === true
    ) {
      return []
    }
    return [{ slug: file.slug, name: path.split(/[\\/]/).pop().replace(/\.md$/i, "") }]
  })
}

export function Flashcards() {
  const component = ({ ctx, allFiles }) =>
    h(
      "div",
      { class: "flashcards", "data-cards": JSON.stringify(eligibleCards(ctx.allFiles, allFiles)) },
      h(
        "button",
        { class: "flashcards-open", type: "button", title: "闪卡", "aria-label": "打开闪卡" },
        h(
          "svg",
          {
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "1.8",
            "aria-hidden": "true",
          },
          h("rect", { x: "5", y: "4", width: "16", height: "14", rx: "2" }),
          h("path", { d: "M3 8v11a2 2 0 0 0 2 2h13M9 9h8M9 13h5" }),
        ),
      ),
      h(
        "dialog",
        { class: "flashcards-dialog", "aria-labelledby": "flashcards-heading" },
        h("button", { class: "flashcards-close", type: "button", "aria-label": "关闭闪卡" }, "×"),
        h("h2", { id: "flashcards-heading" }, "记忆卡片"),
        h(
          "div",
          { class: "flashcards-content" },
          h("h3", { class: "flashcards-title" }),
          h("p", { class: "flashcards-status", role: "status" }),
          h("div", { class: "flashcards-answer", hidden: true }),
        ),
        h(
          "div",
          { class: "flashcards-actions" },
          h("button", { class: "flashcards-action", type: "button" }, "显示答案"),
        ),
      ),
    )
  component.css = css
  component.afterDOMLoaded = script
  return component
}
