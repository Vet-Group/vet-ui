import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'theme.css'), 'utf8')
const touch = css.slice(css.indexOf('@media (hover: none)'))

/** The declarations of the rule of the touch block whose selector starts with `selector`. */
function rule(selector: string): string {
  const at = touch.indexOf(`\n      ${selector}`)
  expect(at, selector).toBeGreaterThan(0)
  return touch.slice(touch.indexOf('{', at) + 1, touch.indexOf('}', at))
}

it('draws a tab, a choice of a tray and a chip the same under a finger as at rest', () => {
  expect(rule('.vet-tab:hover:not(:active)')).toContain('background-color: transparent')
  expect(rule('.vet-tray-item:not(')).toContain('background-color: transparent')
  for (const name of ['line', 'ground', 'edge', 'text']) expect(rule(':is(button, a, label.border-line):hover:not(:active)')).toContain(`--now-${name}: initial`)
})

it('repaints the whole of each when it changes', () => {
  expect(touch).toMatch(/:is\(\.vet-tab, \.vet-tray-item, [^{]*\.rounded-pill[^{]*\{\s*transform: translateZ\(0\);/)
})
