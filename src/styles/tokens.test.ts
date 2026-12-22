import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
// The rule lives in plain JS next to the ESLint config; it has no type declarations.
// @ts-expect-error untyped module
import { COLOR_PATTERN } from '../../eslint-rules/no-hardcoded-colors.js'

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

/** The text and background pairs the app uses; each must reach 4.5:1 (WCAG 2.1 AA, UX-09) in both themes. */
const PAIRS: [string, string][] = [
  ['text', 'bg-app'],
  ['text', 'bg-surface'],
  ['text', 'bg-selected'],
  ['text-secondary', 'bg-surface'],
  ['text-secondary', 'bg-selected'],
  ['text-muted', 'bg-surface'],
  ['text-muted', 'bg-app'],
  ['text-muted', 'bg-selected'],
  ['ink', 'bg-surface'],
  ['on-ink', 'ink'],
  ['on-ink', 'ink-hover'],
  ['brand', 'bg-surface'],
  ['on-accent', 'accent'],
  ['on-accent', 'accent-hover'],
  ['accent-text', 'bg-surface'],
  ['accent-text', 'accent-soft'],
  ['critical', 'bg-surface'],
  ['critical', 'critical-bg'],
  ['blocked', 'bg-surface'],
  ['blocked', 'blocked-bg'],
  ['attention', 'bg-surface'],
  ['attention', 'attention-bg'],
  ['danger-strong', 'danger-bg'],
  ['warn', 'warn-bg'],
  ['success', 'success-bg'],
  ['info', 'info-bg'],
  ['review', 'review-bg'],
  ['neutral', 'neutral-bg'],
  ['sidebar-text', 'sidebar-bg'],
  ['sidebar-text', 'sidebar-hover'],
  ['sidebar-muted', 'sidebar-bg'],
  ['sidebar-muted', 'sidebar-hover'],
  ['on-sidebar-active', 'sidebar-active'],
  ...Array.from({ length: 12 }, (_, i): [string, string] => [`store-${i + 1}`, `store-${i + 1}-bg`]),
]

function hex(name: string, tokens: Map<string, string>): string {
  const value = tokens.get(name)
  if (!value) throw new Error(`no token --vet-${name}`)
  const alias = /^var\(--vet-([\w-]+)\)$/.exec(value)
  if (alias) return hex(alias[1] as string, tokens)
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`--vet-${name} is not a #rrggbb colour: ${value}`)
  return value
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

describe('design tokens (PRD 7.2)', () => {
  const tokens = LIGHT

  it('carry the design values', () => {
    expect(hex('bg-app', tokens)).toBe('#f3f6fa')
    expect(hex('bg-surface', tokens)).toBe('#ffffff')
    expect(hex('bg-selected', tokens)).toBe('#f5f7fa')
    expect(hex('border', tokens)).toBe('#dfe5ed')
    expect(hex('divider', tokens)).toBe('#edf0f4')
    expect(hex('text-secondary', tokens)).toBe('#334155')
    expect(hex('text-muted', tokens)).toBe('#667085')
    expect(hex('ink', tokens)).toBe('#20354e')
    expect(hex('critical', tokens)).toBe('#b91c1c')
    expect(hex('critical-bg', tokens)).toBe('#fef2f2')
    expect(hex('blocked', tokens)).toBe('#8a540b')
    expect(hex('blocked-bg', tokens)).toBe('#fff4de')
    expect(hex('success', tokens)).toBe('#116653')
    expect(hex('success-bg', tokens)).toBe('#e7f5f0')
    expect(hex('attention', tokens)).toBe('#334155')
    expect(tokens.get('font-sans')).toMatch(/^'Be Vietnam Pro'/)
    expect(tokens.get('font-mono')).toMatch(/^'IBM Plex Mono'/)
    expect(tokens.get('sidebar-w')).toBe('236px')
    expect(tokens.get('sidebar-w-collapsed')).toBe('60px')
    expect(tokens.get('header-h')).toBe('56px')
    expect(tokens.get('radius-control')).toBe('8px')
    expect(tokens.get('radius-card')).toBe('12px')
    expect(tokens.get('radius-dialog')).toBe('14px')
  })

  it('makes the red of VET the accent, apart from the danger role, the ink and the blue focus ring', () => {
    expect(hex('brand', tokens)).toBe('#c91c24')
    expect(hex('accent', tokens)).toBe('#c91c24')
    expect(hex('accent-hover', tokens)).toBe('#ae1820')
    expect(hex('danger', tokens)).toBe(hex('critical', tokens))
    expect(hex('ink', tokens)).not.toBe(hex('accent', tokens))
    expect(hex('focus-ring', tokens)).toBe('#3978d5')
  })

  it('draws the menu navy, the item in view a red pill marked in gold', () => {
    expect(hex('sidebar-bg', tokens)).toBe('#13263b')
    expect(hex('sidebar-hover', tokens)).toBe('#20354e')
    expect(hex('sidebar-active', tokens)).toBe(hex('accent', tokens))
    expect(hex('sidebar-marker', tokens)).toBe('#ffa619')
  })

  it('give the text and background pairs the app uses at least 4.5:1 (WCAG 2.1 AA, UX-09)', () => {
    expect(lowContrast(tokens)).toEqual([])
  })

  it('draws the edge of a form control at 3:1 or more on the surfaces it sits on (WCAG 2.1 AA, 1.4.11)', () => {
    for (const theme of [LIGHT, DARK]) {
      for (const surface of ['bg-app', 'bg-surface', 'bg-selected']) {
        expect(contrast(hex('border-control', theme), hex(surface, theme))).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('keeps the twelve store tones apart and away from red and amber', () => {
    expect(storeClashes(tokens)).toEqual([])
  })
})

/** The pairs below 4.5:1 under these tokens. */
function lowContrast(tokens: Map<string, string>) {
  return PAIRS.map(([fg, bg]) => ({ fg, bg, ratio: contrast(hex(fg, tokens), hex(bg, tokens)) })).filter(({ ratio }) => ratio < 4.5)
}

/** Store tones that repeat or look like severity: red-dominant, or amber (r and g high, b low). */
function storeClashes(tokens: Map<string, string>): string[] {
  const colors = Array.from({ length: 12 }, (_, i) => hex(`store-${i + 1}`, tokens))
  const clashes = colors.filter((color, index) => colors.indexOf(color) !== index)
  for (const color of colors) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number]
    if (r - Math.max(g, b) > 60 || (r > 150 && g > 100 && b < 60)) clashes.push(color)
  }
  return clashes
}

describe('chart series', () => {
  it('are ink, the red of danger and a grey, each a mark of 3:1 on a card and apart from the others, in both themes', () => {
    for (const tokens of [LIGHT, DARK]) {
      expect(hex('series-1', tokens)).toBe(hex('text', tokens))
      expect(hex('series-2', tokens)).toBe(hex('danger', tokens))
      const [ink, red, grey] = [1, 2, 3].map((n) => hex(`series-${n}`, tokens)) as [string, string, string]
      for (const mark of [ink, red, grey]) expect(contrast(mark, hex('bg-surface', tokens))).toBeGreaterThanOrEqual(3)
      expect(contrast(grey, ink)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(red, ink)).toBeGreaterThanOrEqual(2.5)
      expect(contrast(grey, red)).toBeGreaterThanOrEqual(1.8)
    }
  })
})

describe('dark tokens', () => {
  const colourNames = (tokens: Map<string, string>) => [...tokens].filter(([, value]) => isHex(value)).map(([name]) => name).sort()

  it('give every colour of the light set a dark value under the same name, and change nothing but colours', () => {
    const own = readTokens(DARK_RULE)
    expect(colourNames(own)).toEqual(colourNames(LIGHT))
    const notColour = [...own.keys()].filter((name) => !isHex(own.get(name) as string) && !/^(shadow|overlay)/.test(name))
    expect(notColour).toEqual([])
    expect(DARK_RULE).toMatch(/color-scheme:\s*dark;/)
  })

  it('are navy with the red of VET as the brand and the accent, kept apart from danger, the ink and the focus ring', () => {
    expect(hex('bg-app', DARK)).toBe('#0b1726')
    expect(hex('bg-surface', DARK)).toBe('#12233a')
    expect(hex('border', DARK)).toBe('#2a405c')
    expect(hex('brand', DARK)).toBe('#f05a60')
    expect(hex('accent', DARK)).toBe('#c91c24')
    expect(hex('danger', DARK)).toBe(hex('critical', DARK))
    expect(hex('critical', DARK)).not.toBe(hex('brand', DARK))
    expect(hex('ink', DARK)).not.toBe(hex('accent', DARK))
    expect(hex('focus-ring', DARK)).not.toBe(hex('accent', DARK))
  })

  it('give the same text and background pairs at least 4.5:1', () => {
    expect(lowContrast(DARK)).toEqual([])
  })

  it('keep the focus ring at 3:1 or more against every background, in both themes (WCAG 2.1 1.4.11)', () => {
    for (const tokens of [LIGHT, DARK]) {
      const ring = hex('focus-ring', tokens)
      const faint = ['bg-app', 'bg-surface', 'bg-selected'].filter((bg) => contrast(ring, hex(bg, tokens)) < 3)
      expect(faint).toEqual([])
    }
  })

  it('keep the twelve store tones apart and away from red and amber', () => {
    expect(storeClashes(DARK)).toEqual([])
  })
})

describe('menu (sidebar)', () => {
  it('keeps the gold mark and the focus ring at 3:1 or more against the menu, in both themes (WCAG 2.1 1.4.11)', () => {
    for (const tokens of [LIGHT, DARK]) {
      const menu = hex('sidebar-bg', tokens)
      expect(contrast(hex('sidebar-marker', tokens), menu)).toBeGreaterThanOrEqual(3)
      for (const bg of ['sidebar-bg', 'sidebar-hover']) expect(contrast(hex('sidebar-focus-ring', tokens), hex(bg, tokens))).toBeGreaterThanOrEqual(3)
    }
  })

  it('stays a darker frame than the page and its surfaces in dark', () => {
    for (const bg of ['bg-app', 'bg-surface', 'bg-selected']) expect(luminance(hex('sidebar-bg', DARK))).toBeLessThan(luminance(hex(bg, DARK)))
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

describe('colour utilities', () => {
  const themeCss = readFileSync(join(styles, 'theme.css'), 'utf8')
  const colours = new Set([...themeCss.matchAll(/--color-([\w-]+):/g)].map((match) => match[1] as string))
  // Utilities that share a colour prefix but set no colour (text-xs, border-collapse, ring-inset, ...).
  const NOT_COLOUR = new Set([
    'transparent', 'current', 'inherit',
    'xs', 'sm', 'base', 'lg', 'xl', 'center', 'left', 'right', 'justify', 'start', 'end', 'wrap', 'nowrap', 'balance', 'pretty', 'ellipsis', 'clip',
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
