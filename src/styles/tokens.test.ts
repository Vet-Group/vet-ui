import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
// The rule lives in plain JS next to the ESLint config; it has no type declarations.
// @ts-expect-error untyped module
import { COLOR_PATTERN } from '../../eslint-rules/no-hardcoded-colors.js'
// @ts-expect-error untyped module
import { CSS_SIZE_PATTERN, SIZE_PATTERN } from '../../eslint-rules/no-hardcoded-sizes.js'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const src = join(root, 'src')
const styles = join(src, 'styles')
const scanned = [src]
const tokensCss = readFileSync(join(styles, 'tokens.css'), 'utf8')

/** The declarations of the first rule of tokens.css written for `selector`. */
function block(selector: string): string {
  const start = tokensCss.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`no rule ${selector} in tokens.css`)
  const end = tokensCss.indexOf('}', start)
  return tokensCss.slice(start, end)
}

/** `--vet-name: #rrggbb` and `--vet-name: var(--vet-other)` of one rule of tokens.css. */
function readTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>()
  for (const match of css.matchAll(/--vet-([\w-]+):\s*([^;]+);/g)) tokens.set(match[1] as string, (match[2] as string).trim())
  return tokens
}

const LIGHT = readTokens(block(':root'))
const DARK_RULE = block(":root[data-theme='dark']")
/** What a dark page reads: the dark rule over :root, whose aliases then point at the dark colours. */
const DARK = new Map([...LIGHT, ...readTokens(DARK_RULE)])
const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

/** The text and background pairs the set uses; each must reach 4.5:1 (WCAG 2.1 AA, UX-09) in both themes. */
const PAIRS: [string, string][] = [
  ...['heading', 'text', 'text-secondary', 'link'].flatMap((words) => ['background', 'surface', 'sunken', 'bg-selected', 'field', 'field-hover'].map((ground): [string, string] => [words, ground])),
  // A control at rest, under the pointer, pressed, chosen.
  ...['fill', 'fill-hover', 'fill-press', 'pick', 'pick-hover'].map((ground): [string, string] => ['heading', ground]),
  // How many are late, on the chip that is chosen.
  ...['pick', 'pick-hover'].map((ground): [string, string] => ['error-text', ground]),
  ...['fill', 'fill-hover', 'fill-press'].flatMap((ground): [string, string][] => [['link', ground], ['text', ground]]),
  ...['remove', 'remove-hover', 'remove-press'].map((ground): [string, string] => ['remove-text', ground]),
  ...['lead', 'lead-hover', 'lead-press', 'main', 'main-hover', 'main-press', 'primary', 'primary-hover'].map((ground): [string, string] => ['on-accent', ground]),
  ['off-text', 'off'],
  ['off-text', 'surface'],
  ['heading', 'field-wrong'],
  ['error-text', 'field-wrong'],
  // A row under the pointer, pressed, chosen, late.
  ...['bg-selected', 'row-press', 'bg-chosen', 'row-late'].flatMap((ground): [string, string][] => [['heading', ground], ['text', ground], ['link-row', ground]]),
  ['error-text', 'row-late'],
  ['error-text', 'bg-chosen'],
  ['attention', 'bg-chosen'],
  // A state, on its own ground, on a card and on the page.
  ...(['success', 'warning', 'error', 'info'] as const).flatMap((state): [string, string][] => [[`${state}-text`, `${state}-bg`], ['heading', `${state}-bg`], [`${state}-text`, 'surface'], [`${state}-text`, 'background']]),
  ['review', 'review-bg'],
  ['review', 'surface'],
  ['attention', 'attention-bg'],
  ['attention', 'surface'],
  ['on-ink', 'ink'],
  ['on-ink', 'ink-hover'],
  ['sidebar-on-selected', 'nav-selected'],
  ...Array.from({ length: 12 }, (_, i): [string, string] => [`store-${i + 1}`, `store-${i + 1}-bg`]),
]

/** What is seen without being read: the mark of a choice, the edge of a field, the ring of the keyboard, the sign of a state: 3:1 (1.4.11). */
const MARKS: [string, string][] = [
  ...['surface', 'background', 'bg-chosen', 'pick', 'pick-hover', 'sunken'].map((ground): [string, string] => ['mark', ground]),
  ...['surface', 'background', 'field', 'field-hover', 'bg-selected', 'bg-chosen', 'row-late'].map((ground): [string, string] => ['control-border', ground]),
  ...['surface', 'background', 'bg-selected', 'bg-chosen', 'pick', 'fill'].map((ground): [string, string] => ['focus', ground]),
  ...(['success', 'warning', 'error', 'info'] as const).flatMap((state): [string, string][] => [[state, `${state}-bg`], [state, 'surface']]),
  ['review-dot', 'review-bg'],
  ['attention-dot', 'attention-bg'],
  ['surface', 'mark'],
  ['surface', 'control-border'],
  ['gold', 'nav-selected'],
]

function hex(name: string, tokens: Map<string, string>): string {
  const value = tokens.get(name)
  if (!value) throw new Error(`no token --vet-${name}`)
  const alias = /^var\(--vet-([\w-]+)\)$/.exec(value)
  if (alias) return hex(alias[1] as string, tokens)
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`--vet-${name} is not a #rrggbb colour: ${value}`)
  return value
}

/** The colours a token draws: one, or the ends of a run from one to another, each of which has to carry the words over it. */
function colours(name: string, tokens: Map<string, string>): string[] {
  const value = tokens.get(name) ?? ''
  return value.startsWith('linear-gradient') ? (value.match(/#[0-9a-f]{6}/gi) ?? []) : [hex(name, tokens)]
}

function luminance(color: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** The pairs under `least` with these tokens, the worst end of a run of colours counting. */
function under(pairs: [string, string][], least: number, tokens: Map<string, string>): string[] {
  return pairs.flatMap(([over, ground]) => {
    const ratio = Math.min(...colours(over, tokens).flatMap((a) => colours(ground, tokens).map((b) => contrast(a, b))))
    return ratio < least ? [`${over} on ${ground}: ${ratio.toFixed(2)}`] : []
  })
}

describe('design tokens', () => {
  const SET: Record<string, string> = {
    'background': '#f5f9ff',
    'surface': '#ffffff',
    'sunken': '#f0f5fc',
    'heading': '#16263f',
    'text': '#33425b',
    'text-secondary': '#52617a',
    'link': '#1c57a8',
    'border': '#e3ebf6',
    'divider': '#ecf1f9',
    'control-border': '#6f84a6',
    'fill': '#e7effb',
    'fill-hover': '#d6e4f9',
    'fill-press': '#c2d7f4',
    'pick': '#cfe1fb',
    'field': '#eef3fb',
    'mark': '#2a62b4',
    'focus': '#1769e0',
    'primary': '#c8202f',
    'on-accent': '#ffffff',
    'success': '#12916f',
    'warning': '#b36a05',
    'error': '#cf2536',
    'info': '#2f74d6',
    'gold': '#ffb02e',
    'font-family': `'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif`,
    'font-size-xs': '12px',
    'font-size-sm': '13px',
    'font-size-base': '14px',
    'font-size-md': '15px',
    'font-size-lg': '18px',
    'font-size-xl': '20px',
    'font-size-page': '28px',
    'font-size-metric': '27px',
    'font-weight-regular': '400',
    'font-weight-control': '500',
    'font-weight-medium': '600',
    'font-weight-title': '700',
    'space-1': '4px',
    'space-2': '8px',
    'space-3': '12px',
    'space-4': '16px',
    'space-5': '20px',
    'space-6': '24px',
    'space-8': '32px',
    'space-12': '48px',
    'sidebar-width': '256px',
    'sidebar-collapsed': '64px',
    'topbar-height': '56px',
    'page-padding': '24px',
    'control-height': '34px',
    'control-height-touch': '44px',
    'table-row-height': '48px',
    'table-header-height': '44px',
    'radius-sm': '6px',
    'radius-md': '10px',
    'radius-control': '12px',
    'radius-card': '18px',
    'radius-dialog': '22px',
    'radius-pill': '999px',
  }

  it('carry every variable of the set under its own name and value', () => {
    const wrong = Object.entries(SET).filter(([name, value]) => LIGHT.get(name) !== value).map(([name]) => `--vet-${name}: ${LIGHT.get(name)}`)
    expect(wrong).toEqual([])
  })

  it('keep the older names as aliases, with no value of their own', () => {
    const aliases = ['text-faint', 'accent', 'accent-hover', 'critical', 'danger', 'warn', 'brand', 'sidebar-w', 'shadow-sm', 'shadow-md', 'shadow-dropdown', 'shadow-sheet', 'font-mono', 'chart-mark', 'navy-50', 'navy-100']
    expect(aliases.filter((name) => !/^var\(--vet-[\w-]+\)$/.test(LIGHT.get(name) ?? ''))).toEqual([])
    // V5.1 GD-02.1: one face, codes included.
    expect(LIGHT.get('font-mono')).toBe('var(--vet-font-family)')
  })

  it('make the red of VET the accent, apart from the mark of a choice and the ring of the keyboard', () => {
    for (const tokens of [LIGHT, DARK]) {
      expect(hex('accent', tokens)).toBe('#c8202f')
      expect(hex('mark', tokens)).not.toBe(hex('accent', tokens))
      expect(hex('focus', tokens)).not.toBe(hex('accent', tokens))
      expect(hex('danger', tokens)).toBe(hex('critical', tokens))
    }
  })

  it.each([['light', LIGHT], ['dark', DARK]])('give the words at least 4.5:1, %s', (_, tokens) => expect(under(PAIRS, 4.5, tokens)).toEqual([]))

  it.each([['light', LIGHT], ['dark', DARK]])('give a mark, the edge of a field, the ring of the keyboard and the sign of a state at least 3:1, %s', (_, tokens) => expect(under(MARKS, 3, tokens)).toEqual([]))

  it('keep the initials of a person at 5.5:1 on their disc, in both themes', () => {
    const people = Array.from({ length: 36 }, (_, i): [string, string] => [`person-${i + 1}`, `person-${i + 1}-bg`])
    for (const tokens of [LIGHT, DARK]) expect(under(people, 5.5, tokens)).toEqual([])
  })

  it('move between 120 and 220 ms, and not at all under reduced motion', () => {
    for (const name of ['transition-fast', 'transition-normal', 'transition-slow']) {
      const time = parseInt(LIGHT.get(name) ?? '', 10)
      expect(time, name).toBeGreaterThanOrEqual(120)
      expect(time, name).toBeLessThanOrEqual(220)
      expect(tokensCss.slice(tokensCss.indexOf('@media (prefers-reduced-motion: reduce)'))).toContain(`--vet-${name}: 0s;`)
    }
  })

  it('draw the bar over the page and what opens over it solid without blur, with less transparency and on a weak machine', () => {
    for (const start of ['@supports not (backdrop-filter', '@media (prefers-reduced-transparency: reduce)', ':root[data-plain]']) {
      const rule = tokensCss.slice(tokensCss.indexOf(start), tokensCss.indexOf('}', tokensCss.indexOf(start)))
      for (const name of ['bar', 'float']) expect(rule, start).toContain(`--vet-${name}: var(--vet-surface);`)
    }
  })
})

describe('a weak machine', () => {
  it('changes no name on the page itself, which would work out every element again', () => {
    expect(tokensCss).not.toMatch(/\[data-plain\] \{/)
  })
})

describe('chart series', () => {
  it('are marks of 3:1 on a card in both themes', () => {
    const marks = ['1', '2', '3', '4', '5', '6', 'late'].map((name): [string, string] => [`chart-${name}`, 'surface'])
    for (const tokens of [LIGHT, DARK]) expect(under(marks, 3, tokens)).toEqual([])
  })

  it('keep red for what is late', () => {
    for (const tokens of [LIGHT, DARK]) expect(hex('chart-late', tokens)).toBe(hex('error', tokens))
  })
})

describe('the menu', () => {
  const words: [string, string][] = ['sidebar', 'sidebar-ground', 'sidebar-hover'].flatMap((ground) => ['sidebar-text', 'sidebar-icon', 'sidebar-heading'].map((over): [string, string] => [over, ground]))
  const marks: [string, string][] = ['sidebar', 'sidebar-ground', 'sidebar-hover'].flatMap((ground): [string, string][] => [['sidebar-focus', ground], ['sidebar-mark', ground], ['gold', ground]])

  it.each([['light', LIGHT], ['dark', DARK]])('is read at 4.5:1 and shows its marks and the keyboard at 3:1, %s', (_, tokens) => {
    expect(under(words, 4.5, tokens)).toEqual([])
    expect(under(marks, 3, tokens)).toEqual([])
  })

  it.each([['light', LIGHT], ['dark', DARK]])('shows the white sign of an area on its colour at 3:1, %s', (_, tokens) => {
    const tiles = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-none'].map((tile): [string, string] => ['on-accent', tile])
    expect(under(tiles, 3, tokens)).toEqual([])
  })

  it('shows the screen in view as the red block with the gold mark, in both themes', () => {
    for (const tokens of [LIGHT, DARK]) {
      expect(hex('nav-selected', tokens)).toBe('#c8202f')
      expect(hex('gold', tokens)).toBe('#ffb02e')
    }
  })
})

describe('dark tokens', () => {
  const colourNames = (tokens: Map<string, string>) => [...tokens].filter(([, value]) => isHex(value)).map(([name]) => name).sort()

  it('give every colour of the light set a dark value under the same name, and change nothing but colours, shadows and signs', () => {
    const own = readTokens(DARK_RULE)
    expect(colourNames(own)).toEqual(colourNames(LIGHT))
    const drawn = [...LIGHT].filter(([, value]) => /#[0-9a-f]{6}|rgb\(/i.test(value) && !isHex(value)).map(([name]) => name)
    // The grey of the arrow of a select is seen on both grounds.
    expect(drawn.filter((name) => !own.has(name))).toEqual([])
    const notColour = [...own.keys()].filter((name) => !isHex(own.get(name) as string) && !/^(shadow|overlay|page|pane|bar|float|lead|main|sidebar-ground|tick)/.test(name))
    expect(notColour).toEqual([])
    expect(DARK_RULE).toMatch(/color-scheme:\s*dark;/)
  })

  it('tell the card from the page', () => {
    expect(contrast(hex('surface', DARK), hex('background', DARK))).toBeGreaterThan(1.2)
  })
})

function* sources(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* sources(path)
    else if (/\.(tsx?|css)$/.test(entry.name)) yield path
  }
}

// These two tests start real ESLint instances, which load the whole flat config and the TypeScript parser: about a
// second on an idle machine, several times that when the suite shares the CPU with a build. The default 5 s limit
// measures the machine, not the rule, so they get a limit that only a real hang can reach.
const ESLINT_TIMEOUT_MS = 30_000

describe('no colour outside tokens.css (FE-02)', () => {
  it('finds no colour literal in any source or stylesheet', () => {
    const offenders: string[] = []
    for (const file of scanned.flatMap((dir) => [...sources(dir)])) {
      const name = relative(root, file).split(sep).join('/')
      if (name === 'src/styles/tokens.css' || name.endsWith('.test.ts') || name.endsWith('.test.tsx')) continue
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (COLOR_PATTERN.test(line)) offenders.push(`${name}:${index + 1}: ${line.trim()}`)
        })
    }
    expect(offenders).toEqual([])
  })

  it('makes ESLint fail on a hex colour, a colour function and a palette class in a component', async () => {
    const eslint = new ESLint({ cwd: root })
    const lint = async (code: string) =>
      (await eslint.lintText(code, { filePath: join(src, 'components/probe.tsx') }))[0]?.messages.map((m) => m.ruleId) ?? []

    expect(await lint(`export const a = <div style={{ color: '#dc2626' }} />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const b = <div className="bg-[#fff]" />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint('export const c = `rgb(0 0 0 / 50%)`')).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const d = <div className="text-red-600" />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const e = <div className="bg-white" />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const f = <div style={{ color: 'red' }} />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const g = <div style={{ background: 'white' }} />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint(`export const h = <div className="text-[red]" />`)).toContain('vet/no-hardcoded-colors')
    expect(await lint('export const i = `color: blue`')).toContain('vet/no-hardcoded-colors')
  }, ESLINT_TIMEOUT_MS)

  it('lets tokens and anchors through', async () => {
    const eslint = new ESLint({ cwd: root })
    const code = `export const ok = <a href="#main" className="bg-surface text-ink" style={{ color: 'var(--vet-ink)', width: 'red' }} data-x="green" />`
    const messages = (await eslint.lintText(code, { filePath: join(src, 'components/probe.tsx') }))[0]?.messages ?? []
    expect(messages.filter((m) => m.ruleId === 'vet/no-hardcoded-colors')).toEqual([])
  }, ESLINT_TIMEOUT_MS)
})

describe('no size outside tokens.css (VET Workspace design system v1.0)', () => {
  it('finds no hard-coded font size, spacing, height, radius or shadow in any source or stylesheet', () => {
    const offenders: string[] = []
    for (const file of scanned.flatMap((dir) => [...sources(dir)])) {
      const name = relative(root, file).split(sep).join('/')
      if (name === 'src/styles/tokens.css' || name.endsWith('.test.ts') || name.endsWith('.test.tsx')) continue
      const pattern = name.endsWith('.css') ? CSS_SIZE_PATTERN : SIZE_PATTERN
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (!/^\s*(\/\/|\*|\/\*)/.test(line) && pattern.test(line)) offenders.push(`${name}:${index + 1}: ${line.trim()}`)
        })
    }
    expect(offenders).toEqual([])
  })

  it('makes ESLint fail on a size written as a value, and lets the token names through', async () => {
    const eslint = new ESLint({ cwd: root })
    const lint = async (code: string) =>
      (await eslint.lintText(code, { filePath: join(src, 'components/probe.tsx') }))[0]?.messages.map((m) => m.ruleId) ?? []
    for (const code of [
      `export const a = <div className="text-[13px]" />`,
      `export const b = <div className="px-[18px] gap-[3px]" />`,
      `export const c = <div className="h-[30px]" />`,
      `export const d = <div className="rounded-[6px]" />`,
      `export const e = <div className="shadow-[0_8px_24px_rgba(0,0,0,0.1)]" />`,
      `export const f = <div className="text-2xl rounded-xl shadow-lg" />`,
      `export const g = <div style={{ fontSize: 13 }} />`,
      `export const h = <div style={{ padding: '6px 10px' }} />`,
    ]) expect(await lint(code)).toContain('vet/no-hardcoded-sizes')
    const ok = `export const ok = <div className="text-sm p-3 h-control rounded-md shadow-dropdown w-[150px] top-[48px] shadow-[inset_3px_0_0_var(--vet-gold)]" style={{ fontSize: 'var(--vet-font-size-page)', width: 120 }} />`
    expect(await lint(ok)).not.toContain('vet/no-hardcoded-sizes')
  }, ESLINT_TIMEOUT_MS)
})

describe('colour utilities', () => {
  const themeCss = readFileSync(join(styles, 'theme.css'), 'utf8')
  const colours = new Set([...themeCss.matchAll(/--color-([\w-]+):/g)].map((match) => match[1] as string))
  // Utilities that share a colour prefix but set no colour (text-xs, border-collapse, ring-inset, ...).
  const NOT_COLOUR = new Set([
    'transparent', 'current', 'inherit',
    'xs', 'label', 'sm', 'base', 'md', 'lg', 'xl', 'page', 'metric', 'input-touch', 'center', 'left', 'right', 'justify', 'start', 'end', 'wrap', 'nowrap', 'balance', 'pretty', 'ellipsis', 'clip',
    'collapse', 'separate', 'dashed', 'dotted', 'solid', 'double', 'none', 'hidden', 'inset',
  ])

  it('only name colours that @theme defines (an unknown one generates no CSS)', () => {
    const offenders: string[] = []
    for (const file of scanned.flatMap((dir) => [...sources(dir)])) {
      const name = relative(root, file).split(sep).join('/')
      if (!name.endsWith('.tsx') || name.endsWith('.test.tsx')) continue
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          for (const match of line.matchAll(/(?<=^|[\s'"`:!])(bg|text|border|ring|fill|stroke)-([a-z][a-z0-9-]*[a-z0-9])/g)) {
            const prefix = match[1] as string
            let rest = match[2] as string
            if (prefix === 'border' || prefix === 'ring') rest = rest.replace(/^[lrtbxyse](-|$)/, '')
            if (prefix === 'ring') rest = rest.replace(/^offset-/, '')
            if (prefix === 'border') rest = rest.replace(/^spacing-/, '')
            if (rest === '' || /^\d/.test(rest) || NOT_COLOUR.has(rest) || colours.has(rest)) continue
            offenders.push(`${name}:${index + 1}: ${match[0]}`)
          }
        })
    }
    expect(offenders).toEqual([])
  })
})

describe('names of 0.1.16', () => {
  it('are read by their classes, so an app that sets one on a part of the page still recolours it', () => {
    const themeCss = readFileSync(join(styles, 'theme.css'), 'utf8')
    for (const [name, token] of [['color-ink', 'ink'], ['color-accent', 'accent'], ['color-warn', 'warn'], ['color-danger', 'danger'], ['radius-card', 'radius-card']]) {
      expect(themeCss).toContain(`--${name}: var(--vet-${token});`)
    }
  })
})

it('reads no token that is not there: a name with a slip gives no colour at all, without an error', () => {
  const files = [...sources(join(root, 'src'))].filter((file) => !/\.test\.tsx?$/.test(file)).map((file) => readFileSync(file, 'utf8'))
  const set = new Set(files.flatMap((text) => [...text.matchAll(/(--vet-[\w-]+)['"]?\s*[:\]]/g), ...text.matchAll(/setProperty\(['"](--vet-[\w-]+)/g)].map((match) => match[1])))
  const read = new Set(files.flatMap((text) => [...text.matchAll(/(?:var\(|-\()(--vet-[\w-]+)(?![\w$-])/g)].map((match) => match[1]!)))
  expect([...read].filter((name) => !set.has(name) && !name.endsWith('-'))).toEqual([])
})
