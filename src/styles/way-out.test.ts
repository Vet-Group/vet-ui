import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
/** The selectors of the rules, one by one; a comma inside brackets does not part them. */
const selectors = [...css.matchAll(/([^{};]+)\{/g)].flatMap((rule) => (rule[1] ?? '').split(/,(?![^(]*\))/)).map((one) => one.trim())

it('lets a heading that names a size of the set keep it', () => {
  const levels = selectors.filter((one) => /\bh[23]\b/.test(one))
  expect(levels.length).toBeGreaterThan(3)
  expect(levels.filter((one) => !one.includes(":not([class*='[length:var(--vet-'])"))).toEqual([])
})

it('keeps the room of the arrow of a select out of reach of a padding utility', () => {
  const rule = css.indexOf('select.vet-field:not([multiple], [size]) {\n  padding-right')
  expect(rule).toBeGreaterThan(css.indexOf('\n}', css.indexOf('@layer base')))
})

it('hides the line of a card drawn by hand, but not one that says something', () => {
  const card = css.slice(css.indexOf('#main .rounded-card.border:not('))
  const rule = card.slice(0, card.indexOf('\n}'))
  expect(rule).toContain('&:not(.border-danger, .border-danger-line)')
  expect(rule).toContain("&:not([class*='border-l-'])")
  expect(rule).not.toMatch(/border-color:/)
})

it('draws the bar of a chosen row that is no table row on the row itself', () => {
  expect(selectors).toContain(".vet-row:is([aria-selected='true'], [data-open='true']):not(tr)")
})
