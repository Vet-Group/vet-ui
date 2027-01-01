import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * What made long tables slow under the look "glass" (0.1.27), so that it does not come back:
 * a `:has` on the page itself is asked again after every change on the page; a name set on a row under the pointer is
 * handed down to everything in the row; the ground of a table seen through costs time in
 * every frame in which a menu, a popup or the page moves over it.
 */
const css = ['theme.css', 'tokens.css'].map((file) => readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n')
const selectors = [...css.matchAll(/([^{};]+)\{/g)].map((match) => (match[1] ?? '').replace(/\s+/g, ' ').trim()).filter((text) => !text.startsWith('@'))
/** The page: the document, its body, the shell's main, and the look's own root. */
const PAGE_WIDE_HAS = /(?:^|[\s,(>+~])(?::root|html|body|#root|#main|main|\*)(?:\[[^\]]*\]|\.[\w-]+|:not\([^()]*\))*:has\(/

describe('speed of the look', () => {
  it('knows a page-wide :has', () => {
    for (const bad of ['#main:has(h1)', ':root:has(.x)', ":root[data-look='glass'] #main:has([data-main])::after", 'a, body:has(p)']) expect(bad).toMatch(PAGE_WIDE_HAS)
    for (const good of ['#main label:has(> input)', ':is(#main, dialog) td:has(a)', '.btn:has(> svg)']) expect(good).not.toMatch(PAGE_WIDE_HAS)
  })

  it('has no :has on the page itself: lib/page-marks.ts says it as an attribute', () => {
    expect(selectors.filter((selector) => PAGE_WIDE_HAS.test(selector))).toEqual([])
  })

  it('hands no name down a row that is only pointed at', () => {
    const rule = /&:is\(\[tabindex\], \[class\*='hover:bg-'\]\):hover \{([\s\S]*?)\n {6}\}/.exec(css)
    expect(rule).not.toBeNull()
    expect(rule![1]).not.toMatch(/--[\w-]+\s*:/)
  })

  it('fades neither the ground nor the line of a button: a list that scrolls under the pointer would paint each one again and again', () => {
    const rule = /background: var\(--now-ground, var\(--vet-button-ground\)\);([\s\S]*?)\n {4}\}/.exec(css)
    expect(rule).not.toBeNull()
    expect(/transition-property:([^;]*);/.exec(rule![1] as string)?.[1]?.split(',').map((name) => name.trim())).toEqual(['color'])
  })

  it('gives a table a solid ground in both themes', () => {
    const grounds = [...css.matchAll(/--vet-glass-row: ([^;]+);/g)].map((match) => match[1])
    expect(grounds).toHaveLength(2)
    for (const ground of grounds) expect(ground).not.toContain('transparent')
  })

  it('gives a bar that stays over the page a solid ground in both themes', () => {
    const grounds = [...css.matchAll(/--vet-glass-pane: ([^;]+);/g)].map((match) => match[1])
    expect(grounds).toHaveLength(2)
    for (const ground of grounds) expect(ground).not.toContain('transparent')
  })
})
