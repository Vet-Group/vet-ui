import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const css = ['theme.css', 'elements.css'].map((file) => readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n')

/** Every selector with `:hover`, with the queries and the rules around it. */
function hovered(): { selector: string; queries: string[] }[] {
  const open: string[] = []
  const found: { selector: string; queries: string[] }[] = []
  for (const part of css.matchAll(/([^{};]*)([{};])/g)) {
    const text = (part[1] ?? '').replace(/\s+/g, ' ').trim()
    if (part[2] === '{') {
      if (text.includes(':hover')) found.push({ selector: text, queries: open.filter((one) => one.startsWith('@media')) })
      open.push(text)
    } else if (part[2] === '}') open.pop()
  }
  return found
}

it('draws a control, a choice and a row the same under a finger as at rest: a finger leaves the pointer where it tapped', () => {
  const states = hovered()
  expect(states.length).toBeGreaterThan(8)
  // A link alone keeps its line, which the browser's own style has too.
  expect(states.filter(({ selector, queries }) => selector !== 'a:hover' && !queries.some((query) => query.includes('(hover: hover)'))).map(({ selector }) => selector)).toEqual([])
})

it('repaints the whole of a tab, a choice of a tray and a chip when it changes', () => {
  expect(css).toMatch(/@media \(hover: none\) \{\s*\.vet-tab,\s*\.vet-tray-item,\s*\.vet-chip \{\s*transform: translateZ\(0\);/)
})
