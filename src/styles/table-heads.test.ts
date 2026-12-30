import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, type Browser, type Page } from 'playwright-core'
import { compile } from 'tailwindcss'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/*
 * Which cell is on top while a table scrolls: only a real browser can say, jsdom has no layout. It takes the Chrome of the
 * machine (the GitHub runner has one), so nothing is downloaded.
 */
const here = dirname(fileURLToPath(import.meta.url))
const tailwind = createRequire(import.meta.url).resolve('tailwindcss/index.css')

const COLUMNS = 14
const ROWS = 30
const cells = (tag: 'td' | 'th', word: string) =>
  Array.from({ length: COLUMNS }, (_, n) => `<${tag} class="min-w-[120px] px-3 py-2">${word} ${n}</${tag}>`).join('')

/** A table in its own scrolling box. `head` and `body` are the attributes of the first cell, `end` those of a last one. */
const table = (id: string, head: string, body: string, end?: { head: string; body: string }, box = '') => `
  <div id="${id}" ${box} style="width: 500px; height: 300px; overflow: auto">
    <table>
      <thead><tr><th data-frozen ${head}>Name</th>${cells('th', 'Day')}${end ? `<th data-frozen ${end.head}>Total</th>` : ''}</tr></thead>
      <tbody>${Array.from({ length: ROWS }, (_, n) => `<tr><th ${body}>Row ${n}</th>${cells('td', 'x')}${end ? `<td ${end.body}>9</td>` : ''}</tr>`).join('')}</tbody>
    </table>
  </div>`

// The ways the screens freeze a column today, with the layers they ask for.
const TABLES = {
  'a report': table('report', 'class="sticky left-0 z-10 min-w-[180px] bg-surface"', 'class="sticky left-0 z-10 bg-surface"'),
  'a list whose frozen cells ask for one layer': table('list', 'class="sticky left-0 z-[1] min-w-[180px] bg-surface"', 'class="sticky left-0 z-[1] bg-surface"'),
  'a timesheet with a frozen name and total': table(
    'timesheet',
    'class="sticky top-0 left-0 z-30 min-w-[160px] bg-surface"',
    'class="sticky left-0 z-20 bg-surface"',
    { head: 'class="sticky top-0 right-0 z-30 min-w-[80px] bg-surface"', body: 'class="sticky right-0 z-20 bg-surface"' },
  ),
  'a column placed by its style': table('styled', 'class="sticky z-[1] bg-surface" style="min-width: 160px; left: 0px"', 'class="sticky z-[1] bg-surface" style="left: 0px"'),
  'a table marked too wide by useTableFrame': table('wide', 'class="min-w-[160px]"', '', undefined, 'data-wide'),
}

const page = (look: string, content: string) => `<!doctype html><html ${look}><body><main id="main">${content}</main></body></html>`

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
  const all = [...Object.values(TABLES), RAISED, ...STACKED.map(([, html]) => html)].join('')
  css = compiler.build([...new Set([...all.matchAll(/class="([^"]+)"/g)].flatMap((match) => (match[1] as string).split(' ')))])
  browser = await chromium.launch({ channel: 'chrome' })
}, 60_000)
afterAll(() => browser?.close())

async function open(html: string): Promise<Page> {
  const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await tab.setContent(html)
  await tab.addStyleTag({ content: css })
  return tab
}

/** The share of points of each frozen head cell where that cell is what the eye sees. */
const seen = (tab: Page) =>
  tab.evaluate(() =>
    [...document.querySelectorAll('[data-frozen]')].map((cell) => {
      const { left, top, width, height } = cell.getBoundingClientRect()
      const points = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) => [0.2, 0.5, 0.8].map((y) => document.elementFromPoint(left + width * x, top + height * y)))
      return points.filter((element) => element !== null && cell.contains(element)).length
    }),
  )

// The title of a dialog and a bar of a page stay over a table that scrolls under them; both stick with the layer named here.
const stacked = (layer: string) => `
  <div style="height: 200px; overflow: auto" id="page">
    <div id="bar" class="sticky top-0 ${layer} bg-surface" style="height: 60px">Bar</div>
    ${table('under', 'class="sticky left-0 z-10 bg-surface"', 'class="sticky left-0 z-10 bg-surface"')}
    <div style="height: 600px"></div>
  </div>`
const STACKED = [
  ['a bar of the page', stacked('z-[2]')],
  ['the title of a dialog', `<div role="dialog">${stacked('z-10')}</div>`],
] as const
// A cell in the middle of the body that asks for the highest layer a screen uses.
const RAISED = table('raised', 'class="sticky left-0"', 'class="sticky left-0"').replaceAll('<td class="', '<td class="relative z-20 bg-surface ')

describe.each([
  ['today', ''],
  ['glass', 'data-look="glass"'],
  ['dark glass', 'data-look="glass" data-theme="dark"'],
])('frozen columns of a table, %s look', (_, look) => {
  it.each(Object.entries(TABLES))('%s keeps the heads of its frozen columns on top', async (_name, html) => {
    const tab = await open(page(look, html))
    for (const [left, top] of [[0, 0], [300, 0], [0, 300], [300, 300]] as const) {
      await tab.evaluate(([x, y]) => document.querySelector('#main > div')?.scrollTo(x, y), [left, top] as const)
      expect(await seen(tab), `scrolled ${left} across, ${top} down`).toEqual((await tab.locator('[data-frozen]').all()).map(() => 15))
    }
    await tab.close()
  })

  it('keeps an ordinary head over a raised cell of the body', async () => {
    const tab = await open(page(look, RAISED))
    await tab.evaluate(() => document.querySelector('#raised')?.scrollTo(0, 300))
    expect(await tab.evaluate(() => {
      const head = document.querySelectorAll('#raised thead th')[1] as HTMLElement
      const { left, top, width, height } = head.getBoundingClientRect()
      return [0.2, 0.5, 0.8].every((y) => head.contains(document.elementFromPoint(left + width / 2, top + height * y)))
    })).toBe(true)
    await tab.close()
  })

  it.each(STACKED)('leaves %s over the head of a table', async (_name, html) => {
    const tab = await open(page(look, html))
    await tab.evaluate(() => document.querySelector('#page')?.scrollTo(0, 80))
    expect(await tab.evaluate(() => {
      const bar = document.querySelector('#bar') as HTMLElement
      const { left, top, width } = bar.getBoundingClientRect()
      return [10, 30, 50].every((y) => [10, width / 4, width / 2].every((x) => document.elementFromPoint(left + x, top + y) === bar))
    })).toBe(true)
    await tab.close()
  })
})
