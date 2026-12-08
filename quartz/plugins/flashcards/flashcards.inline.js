document.addEventListener("nav", () => {
  const container = document.querySelector(".flashcards")
  if (!container) return
  const dialog = container.querySelector(".flashcards-dialog")
  const openButton = container.querySelector(".flashcards-open")
  const closeButton = container.querySelector(".flashcards-close")
  const content = container.querySelector(".flashcards-content")
  const title = container.querySelector(".flashcards-title")
  const status = container.querySelector(".flashcards-status")
  const answer = container.querySelector(".flashcards-answer")
  const action = container.querySelector(".flashcards-action")
  let cards = []
  let current = -1
  let request
  let generation = 0

  function choose() {
    generation++
    request?.abort()
    content.scrollTop = 0
    answer.replaceChildren()
    answer.hidden = true
    action.textContent = "显示答案"
    action.dataset.state = "reveal"
    status.textContent = ""
    if (cards.length === 0) {
      current = -1
      title.textContent = ""
      status.textContent = "暂无可用的闪卡。"
      action.disabled = true
      return
    }
    const previous = current
    current = Math.floor(
      Math.random() * (cards.length - (previous >= 0 && cards.length > 1 ? 1 : 0)),
    )
    if (previous >= 0 && cards.length > 1 && current >= previous) current++
    title.textContent = cards[current].name
    action.disabled = false
  }

  async function open() {
    if (dialog.open) return
    const thisGeneration = ++generation
    dialog.showModal()
    action.focus()
    title.textContent = ""
    answer.replaceChildren()
    answer.hidden = true
    action.textContent = "显示答案"
    action.dataset.state = "reveal"
    status.textContent = "正在加载闪卡……"
    action.disabled = true
    try {
      const response = await fetch(new URL("contentIndex.json", window.quartzStaticUrl))
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const index = await response.json()
      if (thisGeneration !== generation || !dialog.open || !container.isConnected) return
      cards = JSON.parse(container.dataset.cards).filter((card) => Object.hasOwn(index, card.slug))
      if (current >= cards.length) current = -1
      choose()
    } catch (error) {
      if (thisGeneration !== generation) return
      console.error("[Flashcards] Failed to load cards:", error)
      status.textContent = "闪卡加载失败，请关闭后重试。"
    }
  }

  async function showAnswer() {
    if (current < 0) return
    const card = cards[current]
    const thisGeneration = ++generation
    request?.abort()
    request = new AbortController()
    action.disabled = true
    status.textContent = "正在加载答案……"
    try {
      const root = new URL("../", window.quartzStaticUrl)
      const url = new URL(card.slug.split("/").map(encodeURIComponent).join("/"), root)
      const response = await fetch(url, { signal: request.signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const page = new DOMParser().parseFromString(await response.text(), "text/html")
      const article = page.querySelector("main article")
      if (!article) throw new Error("Page content not found")
      if (thisGeneration !== generation || !dialog.open) return
      const pageUrl = response.url || url.href
      for (const element of article.querySelectorAll("[href], [src]")) {
        for (const attribute of ["href", "src"]) {
          const value = element.getAttribute(attribute)
          if (value) element.setAttribute(attribute, new URL(value, pageUrl).href)
        }
      }
      answer.replaceChildren(article)
      answer.hidden = false
      status.textContent = ""
      action.textContent = "下一张"
      action.dataset.state = "next"
      action.disabled = cards.length < 2
    } catch (error) {
      if (thisGeneration !== generation || error.name === "AbortError") return
      console.error("[Flashcards] Failed to load answer:", error)
      status.textContent = "答案加载失败，请重试。"
      action.disabled = false
    }
  }

  function close() {
    generation++
    request?.abort()
    if (dialog.open) dialog.close()
  }
  function onBackdrop(event) {
    if (event.target === dialog) close()
  }
  function onKey(event) {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    }
    if (
      event.key === " " &&
      dialog.open &&
      !event.repeat &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.target?.closest?.(
        "a, input, textarea, select, button:not(.flashcards-action), [contenteditable='true']",
      )
    ) {
      event.preventDefault()
      if (!action.disabled) onAction()
    }
  }
  function onAction() {
    if (answer.hidden) void showAnswer()
    else choose()
  }
  openButton.addEventListener("click", open)
  closeButton.addEventListener("click", close)
  action.addEventListener("click", onAction)
  dialog.addEventListener("click", onBackdrop)
  dialog.addEventListener("cancel", close)
  document.addEventListener("keydown", onKey, true)
  window.addCleanup(() => {
    close()
    openButton.removeEventListener("click", open)
    closeButton.removeEventListener("click", close)
    action.removeEventListener("click", onAction)
    dialog.removeEventListener("click", onBackdrop)
    dialog.removeEventListener("cancel", close)
    document.removeEventListener("keydown", onKey, true)
  })
})
