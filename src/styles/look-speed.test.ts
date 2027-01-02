import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * What made long tables slow in an earlier look (0.1.27), and what this one must not bring: a `:has` on the page itself is asked
 * again after every change on the page; a name set on a row under the pointer is handed down to everything in the row; a
 * ground that is seen through or blurred costs time in every frame that moves under it; a colour that fades is painted again
 * and again while a list scrolls under the pointer.
 */
const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const [theme, elements, tokens] = ['theme.css', 'elements.css', 'tokens.css'].map(read) as [string, string, string]
const css = [theme, elements, tokens].join('\n')
const selectors = [...css.matchAll(/([^{};]+)\{/g)].map((match) => (match[1] ?? '').replace(/\s+/g, ' ').trim()).filter((text) => !text.startsWith('@'))
/** The page: the document, its body, the shell's main. */
const PAGE_WIDE_HAS = /(?:^|[\s,(>+~])(?::root|html|body|#root|#main|main|\*)(?:\[[^\]]*\]|\.[\w-]+|:not\([^()]*\))*:has\(/

/** The declarations of a rule at the start of a line, its nested rules with them. */
function rule(sheet: string, selector: string): string {
  const at = sheet.search(new RegExp(`^ *${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{`, 'm'))
  if (at < 0) throw new Error(`no rule ${selector}`)
  let depth = 0
  for (let i = sheet.indexOf('{', at); i < sheet.length; i++) {
    depth += sheet[i] === '{' ? 1 : sheet[i] === '}' ? -1 : 0
    if (!depth) return sheet.slice(at, i)
  }
  throw new Error(`${selector} does not end`)
}

/** The selectors a declaration stands under, innermost last. */
function holders(sheet: string, declaration: RegExp): string[] {
  const open: string[] = []
  const found: string[] = []
  for (const part of sheet.matchAll(/([^{};]*)([{};])/g)) {
    const text = (part[1] ?? '').replace(/\s+/g, ' ').trim()
    if (part[2] === '{') open.push(text)
    else {
      if (declaration.test(text)) found.push(open.filter((one) => !one.startsWith('@')).join(' '))
      if (part[2] === '}') open.pop()
    }
  }
  return found
}

describe('speed of the look', () => {
  it('knows a page-wide :has', () => {
    for (const bad of ['#main:has(h1)', ':root:has(.x)', "html[data-theme='dark'] #main:has([data-main])::after", 'a, body:has(p)']) expect(bad).toMatch(PAGE_WIDE_HAS)
    for (const good of ['#main label:has(> input)', ':is(#main, dialog) td:has(a)', '.btn:has(> svg)']) expect(good).not.toMatch(PAGE_WIDE_HAS)
  })

  it('has no :has on the page itself: lib/page-marks.ts says it as an attribute', () => {
    expect(selectors.filter((selector) => PAGE_WIDE_HAS.test(selector))).toEqual([])
  })

  it('hands no name down a row, whatever its state', () => {
    expect(rule(theme, '.vet-row')).not.toMatch(/--[\w-]+\s*:/)
  })

  it('blurs only the bar over the page, the bar at the foot of a phone and the one thing open over the page', () => {
    expect([...new Set(holders(css, /^(-webkit-)?backdrop-filter:(?! none)/))].filter((where) => !where.includes('::picker(select)')).sort()).toEqual(['.vet-bar', '.vet-float', '.vet-foot'])
  })

  it('writes each blur out, as Safari 18 leaves out one given by a token, and has none on a weak machine', () => {
    expect(css).not.toMatch(/backdrop-filter:[^;{]*var\(/)
    expect(holders(css, /^backdrop-filter: none/)).toContain(':root[data-plain] :is(.vet-bar, .vet-foot, .vet-float)')
  })

  it('moves transform and opacity alone, and for no longer than the tokens say', () => {
    const moved = [...css.matchAll(/transition:([^;]+);/g)].flatMap((match) => (match[1] ?? '').split(/,(?![^(]*\))/).map((one) => one.trim()))
    expect(moved.length).toBeGreaterThan(4)
    for (const one of moved) expect(one).toMatch(/^(transform|opacity) var\(--vet-transition-(fast|normal|slow)\)/)
    expect(css).not.toMatch(/transition-property:/)
    for (const match of elements.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)) for (const line of (match[1] ?? '').matchAll(/([\w-]+):/g)) expect(['opacity', 'transform']).toContain(line[1])
  })

  it('moves nothing at rest: only what stands in for data while it loads goes on by itself', () => {
    expect(holders(css, /\binfinite\b/)).toEqual([''])
    expect(css).toMatch(/@utility animate-skeleton \{[^}]*infinite/)
  })

  it('gives a table, a card, a dialog and a field a solid ground in both themes', () => {
    for (const name of ['surface', 'sunken', 'pane', 'field', 'bg-selected', 'bg-chosen', 'row-late']) {
      const grounds = [...tokens.matchAll(new RegExp(`--vet-${name}: ([^;]+);`, 'g'))].map((match) => match[1])
      expect(grounds, name).toHaveLength(2)
      for (const ground of grounds) expect(ground, name).not.toMatch(/transparent|rgb\(|\/ 0?\./)
    }
  })

  it('draws no line round an element', () => {
    expect(holders(elements, /^border(-width|-style)?: (?!0$)/)).toEqual([])
  })
})
