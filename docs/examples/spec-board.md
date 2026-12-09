---
title: Example spec board
---

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'

let observer
let frame

// The board picks its colours from prefers-color-scheme, while the docs site switches theme with
// a class on <html>. Copy the board's own light or dark variables onto its root so both agree.
function syncTheme() {
  const doc = frame && frame.contentDocument
  if (!doc || !doc.styleSheets.length) return
  const dark = document.documentElement.classList.contains('dark')
  // The token sets are the top-level `:root` rule and the `:root` rule inside the dark media block;
  // other dark media rules (link colours) are not token sets.
  let light = null
  let night = null
  for (const sheet of doc.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (!light && rule.selectorText === ':root') light = rule.style
      if (!night && /prefers-color-scheme:\s*dark/.test(rule.conditionText || '')) {
        const tokens = [...rule.cssRules].find((r) => r.selectorText === ':root')
        if (tokens) night = tokens.style
      }
    }
  }
  const root = doc.documentElement.style
  for (const set of [light, night]) {
    if (!set) continue
    for (const name of set) if (name.startsWith('--') || name === 'color-scheme') root.removeProperty(name)
  }
  const chosen = dark ? night : light
  if (!chosen) return
  for (const name of chosen) root.setProperty(name, chosen.getPropertyValue(name))
  root.setProperty('color-scheme', dark ? 'dark' : 'light')
}

onMounted(() => {
  frame = document.querySelector('iframe[title^="Example spec board"]')
  if (!frame) return
  observer = new MutationObserver(syncTheme)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  frame.addEventListener('load', syncTheme)
  syncTheme()
})
onBeforeUnmount(() => observer && observer.disconnect())
</script>

# Example spec board

The spec board shows every spec of a project in one page: its status, its acceptance criteria and the tasks that cover them. It reads the `.ai/specs/` folder and needs no server. The board below is the Hireboard worked example, so you can scroll through a real set of specs before writing your own.

[Open the board full page](../example-board.html)

<iframe src="../example-board.html" title="Example spec board: the Hireboard specs" width="100%" height="720" loading="lazy"></iframe>

<style>
.vp-doc iframe[title^="Example spec board"] { border: 1px solid var(--vp-c-divider); border-radius: 8px; }
@media (max-width: 640px) { .vp-doc iframe[title^="Example spec board"] { height: 480px; } }
</style>

To run the board on your own specs, use the `spec-board` skill. The chapters that produced these specs are in the [Hireboard example](job-board/README.md).
