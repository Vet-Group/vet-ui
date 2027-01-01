import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, type Browser } from 'playwright-core'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { compile } from 'tailwindcss'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Button } from '../components/ui/button'

/*
 * Words on a ground the look changes under them: a chosen day of a calendar asks for white words where what is chosen is pale,
 * a lead button in a row of a table is a link like the code of the row, a hint stands in the dark bar of the ticked rows. The
 * colours come from classes, tokens and the look together, so a real browser reads them. The classes are taken out of the
 * components, so the test follows them.
 */
const here = dirname(fileURLToPath(import.meta.url))
const tailwind = createRequire(import.meta.url).resolve('tailwindcss/index.css')
const source = (file: string) => readFileSync(resolve(here, '../components', file), 'utf8')
const picker = source('ui/date-range-picker.tsx')
const edge = /edge \? '([^']+)'/.exec(picker)?.[1] ?? ''
const inside = /inside \? '([^']+)'/.exec(picker)?.[1] ?? ''

const bar = /"(fixed [^"]*bg-ink[^"]*)"/.exec(source('data-table/bulk-bar.tsx'))?.[1] ?? ''

const day = (id: string, classes: string, state: string) => `<button id="${id}" type="button" class="h-9 min-w-9 rounded-control tabular-nums ${classes}" ${state}>31</button>`
/** A button that is a link, as the next step of an order is in its row. */
const row = (id: string, variant: 'lead' | 'primary' | 'secondary') =>
  `<table><tbody><tr><td>${renderToStaticMarkup(createElement(Button, { asChild: true, variant, size: 'sm' }, createElement('a', { id, href: '#' }, 'Open')))}</td></tr></tbody></table>`
const PARTS = [
  day('end of a range', edge, 'aria-pressed="true"'),
  day('end of a range that is today', edge, 'aria-pressed="true" aria-current="date"'),
  day('day of a grid', edge, 'aria-selected="true"'),
  day('day inside a range', inside, 'aria-pressed="false"'),
  day('today inside a range', inside, 'aria-pressed="false" aria-current="date"'),
  row('lead button in a row', 'lead'),
  row('primary button in a row', 'primary'),
  row('button in a row', 'secondary'),
  `<div class="${bar}" style="position: static"><span id="hint in the bar of the ticked rows" class="text-muted">50 at most</span></div>`,
]
const NAMES = PARTS.map((html) => /id="([^"]+)"/.exec(html)?.[1] as string)

let browser: Browser
let css: string

beforeAll(async () => {
  const compiler = await compile(readFileSync(resolve(here, 'theme.css'), 'utf8'), {
    base: here,
    loadStylesheet: async (id, base) => {
      const path = id === 'tailwindcss' ? tailwind : resolve(base, id)
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
    },
  })
  css = compiler.build([...new Set([...PARTS.join('').matchAll(/class="([^"]+)"/g)].flatMap((match) => (match[1] as string).split(' ')))])
  browser = await chromium.launch({ channel: 'chrome' })
}, 60_000)
afterAll(() => browser?.close(), 60_000)

it('reads the classes out of the components', () => {
  expect(edge).toContain('bg-accent')
  expect(inside).toContain('bg-accent-soft')
  expect(bar).toContain('bg-ink')
})

describe.each([
  ['light', 'data-look="glass" data-theme="light"'],
  ['dark', 'data-look="glass" data-theme="dark"'],
])('words on their ground, %s', (_, look) => {
  it.each(NAMES)('%s: read at 4.5 to 1, also under the pointer', async (name) => {
    const tab = await browser.newPage({ reducedMotion: 'reduce' })
    await tab.setContent(`<!doctype html><html ${look}><body><main id="main" class="bg-surface">${PARTS.join('')}</main></body></html>`)
    await tab.addStyleTag({ content: css })
    const contrast = () =>
      tab.evaluate((id) => {
        const element = document.getElementById(id) as HTMLElement
        const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
        const points = (colour: string) => {
          pen.clearRect(0, 0, 1, 1)
          pen.fillStyle = colour
          pen.fillRect(0, 0, 1, 1)
          return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]
        }
        const light = (colour: string) => {
          const [red, green, blue] = points(colour).map((point) => (point / 255 <= 0.03928 ? point / 255 / 12.92 : ((point / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number]
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue
        }
        const words = light(getComputedStyle(element).color)
        // The ground is the first one under the words that is drawn. Where it runs from one colour to another, each has to carry them.
        let ground: HTMLElement | null = element
        const plain = (box: HTMLElement) => getComputedStyle(box).backgroundImage === 'none'
        while (ground && plain(ground) && getComputedStyle(ground).backgroundColor === 'rgba(0, 0, 0, 0)') ground = ground.parentElement
        if (!ground) throw new Error('no ground under the words')
        const style = getComputedStyle(ground)
        const grounds = plain(ground) ? [style.backgroundColor] : (style.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^)]*\)/g) ?? [])
        if (!grounds.length) throw new Error(`no colour read from ${style.backgroundImage}`)
        return Math.min(...grounds.map(light).map((under) => (Math.max(words, under) + 0.05) / (Math.min(words, under) + 0.05)))
      }, name)
    expect(await contrast()).toBeGreaterThanOrEqual(4.5)
    await tab.locator(`[id="${name}"]`).hover()
    expect(await contrast()).toBeGreaterThanOrEqual(4.5)
    await tab.close()
  })
})
