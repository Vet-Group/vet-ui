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

/** The text and background pairs the app uses; each must reach 4.5:1 (WCAG 2.1 AA, UX-09) in both themes. */
const PAIRS: [string, string][] = [
  ['heading', 'background'],
  ['heading', 'surface'],
  ['heading', 'bg-selected'],
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'bg-selected'],
  ['text-secondary', 'surface'],
  ['text-secondary', 'background'],
  ['text-secondary', 'bg-selected'],
  ['on-ink', 'ink'],
  ['on-ink', 'ink-hover'],
  ['brand', 'surface'],
  ['on-accent', 'primary'],
  ['on-accent', 'primary-hover'],
  ['accent-text', 'surface'],
  ['accent-text', 'accent-soft'],
  ['error-text', 'surface'],
  ['error-text', 'error-bg'],
  ['warning-text', 'surface'],
  ['warning-text', 'warning-bg'],
  ['attention', 'surface'],
  ['attention', 'attention-bg'],
  ['success-text', 'success-bg'],
  ['info-text', 'info-bg'],
  ['review', 'review-bg'],
  ['sidebar-text', 'sidebar'],
  ['sidebar-icon', 'sidebar'],
  ['sidebar-text', 'sidebar-hover'],
  ['sidebar-on-selected', 'nav-selected'],
  ['heading', 'navy-100'],
  ['heading', 'navy-200'],
  ['heading', 'bg-chosen'],
  ['text', 'bg-chosen'],
  ['attention', 'bg-chosen'],
  ['link', 'surface'],
  ['link', 'bg-selected'],
  ['link', 'bg-chosen'],
  ['error-text', 'navy-50'],
  ['text-secondary', 'navy-50'],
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

  // VET Workspace design system v1.0: every variable of the set, and every colour as V5 F6 gives it.
  const SET: Record<string, string> = {
    'brand-red': '#ed2027', primary: '#c91c24', 'primary-hover': '#ae1820', gold: '#ffa619',
    sidebar: '#13263b', 'sidebar-hover': '#20354e', 'sidebar-text': '#dce5ef', 'sidebar-icon': '#b8c5d5',
    background: '#f3f6fa', surface: '#ffffff', border: '#dfe5ed', divider: '#edf0f4',
    heading: '#20354e', text: '#334155', 'text-secondary': '#667085', 'text-muted': '#8490a0',
    success: '#168a72', 'success-bg': '#e7f5f0', warning: '#d98c22', 'warning-bg': '#fff4de',
    error: '#d92d20', 'error-bg': '#feeceb', info: '#3978d5', 'info-bg': '#eaf1fc', focus: '#3978d5',
    'font-family': `'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif`,
    'font-size-xs': '12px', 'font-size-sm': '13px', 'font-size-base': '14px', 'font-size-md': '15px', 'font-size-lg': '18px',
    'font-size-xl': '20px', 'font-size-page': '28px', 'font-size-metric': '32px',
    'font-weight-regular': '400', 'font-weight-medium': '500', 'font-weight-semibold': '600', 'font-weight-bold': '700',
    'space-1': '4px', 'space-2': '8px', 'space-3': '12px', 'space-4': '16px', 'space-5': '20px', 'space-6': '24px',
    'space-8': '32px', 'space-12': '48px',
    'sidebar-width': '256px', 'sidebar-collapsed': '64px', 'topbar-height': '64px', 'page-padding': '24px',
    'control-height': '40px', 'table-row-height': '48px', 'table-header-height': '44px',
    'radius-sm': '4px', 'radius-md': '8px', 'radius-icon': '10px', 'radius-lg': '12px',
    'shadow-sm': '0 1px 3px rgba(19, 38, 59, 0.05)', 'shadow-md': '0 4px 12px rgba(19, 38, 59, 0.06)',
    'shadow-dropdown': '0 8px 24px rgba(19, 38, 59, 0.1)', 'shadow-modal': '0 16px 48px rgba(19, 38, 59, 0.16)',
    'transition-fast': '150ms', 'transition-normal': '200ms',
  }

  it('carry every variable of the set under its own name and value', () => {
    const wrong = Object.entries(SET).filter(([name, value]) => tokens.get(name) !== value).map(([name]) => `--vet-${name}: ${tokens.get(name)}`)
    expect(wrong).toEqual([])
  })

  it('keep the older names as aliases of the set, with no value of their own', () => {
    const aliases = ['text-faint', 'ink', 'accent', 'critical', 'danger', 'warn', 'focus-ring',
      'sidebar-w', 'header-h', 'radius-control', 'radius-card', 'shadow-pop']
    expect(aliases.filter((name) => !/^var\(--vet-[\w-]+\)$/.test(tokens.get(name) ?? ''))).toEqual([])
    expect(hex('background', tokens)).toBe('#f3f6fa')
    expect(hex('ink', tokens)).toBe('#20354e')
    expect(hex('critical', tokens)).toBe('#b42318')
    expect(hex('blocked', tokens)).toBe('#8a540b')
    // V5.1 GD-02.1: one face, codes included.
    expect(tokens.get('font-mono')).toBe('var(--vet-font-family)')
  })

  it('makes the red of VET the accent, apart from the danger role and the ink, with a blue focus ring (V3)', () => {
    expect(hex('brand', tokens)).toBe('#c91c24')
    expect(hex('accent', tokens)).toBe('#c91c24')
    expect(hex('danger', tokens)).toBe(hex('critical', tokens))
    expect(hex('ink', tokens)).not.toBe(hex('accent', tokens))
    // V3 GD-10.4: the focus ring is blue, apart from the red of an action.
    expect(hex('focus-ring', tokens)).toBe('#3978d5')
  })

  it('give the text and background pairs the app uses at least 4.5:1 (WCAG 2.1 AA, UX-09)', () => {
    expect(lowContrast(tokens)).toEqual([])
  })
})

/** The pairs below 4.5:1 under these tokens. */
function lowContrast(tokens: Map<string, string>) {
  return PAIRS.map(([fg, bg]) => ({ fg, bg, ratio: contrast(hex(fg, tokens), hex(bg, tokens)) })).filter(({ ratio }) => ratio < 4.5)
}

describe('chart series', () => {
  // V5 F6 and GD-08.8, in its order.
  const V5 = { 1: '#3978d5', 2: '#168a72', 3: '#d98c22', 4: '#8265c5', 5: '#21859b', 6: '#536b87', mark: '#c91c24', other: '#9caec2' }

  it('are the eight colours of V5, and the series of a chart are its first three', () => {
    for (const [name, value] of Object.entries(V5)) expect(hex(`chart-${name}`, LIGHT), name).toBe(value)
    for (const tokens of [LIGHT, DARK]) for (const n of [1, 2, 3]) expect(hex(`series-${n}`, tokens)).toBe(hex(`chart-${n}`, tokens))
  })

  it('are marks of 3:1 on a card in both themes, but the two V5 itself lists under it, which always carry words', () => {
    const faint = (tokens: Map<string, string>) =>
      Object.keys(V5).filter((name) => contrast(hex(`chart-${name}`, tokens), hex('surface', tokens)) < 3)
    expect(faint(LIGHT)).toEqual(['3', 'other'])
    expect(faint(DARK)).toEqual([])
  })
})

describe('the menu', () => {
  it('shows the screen in view as the red block with the gold marker (V5 GD-04.1), in both themes', () => {
    for (const tokens of [LIGHT, DARK]) {
      expect(hex('nav-selected', tokens)).toBe('#c91c24')
      expect(hex('nav-marker', tokens)).toBe('#ffa619')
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

  it('are the two navies of V5: the page and the card, the menu apart from both, the main button and the gold as in the light set', () => {
    expect(hex('background', DARK)).toBe(hex('sidebar', LIGHT))
    expect(hex('surface', DARK)).toBe(hex('sidebar-hover', LIGHT))
    for (const name of ['primary', 'primary-hover', 'gold']) expect(hex(name, DARK), name).toBe(hex(name, LIGHT))
    expect(new Set(['background', 'surface', 'sidebar'].map((name) => hex(name, DARK))).size).toBe(3)
    expect(contrast(hex('surface', DARK), hex('background', DARK))).toBeGreaterThan(1.2)
    expect(hex('danger', DARK)).toBe(hex('critical', DARK))
    expect(hex('ink', DARK)).not.toBe(hex('accent', DARK))
  })

  it('give the same text and background pairs at least 4.5:1', () => {
    expect(lowContrast(DARK)).toEqual([])
  })

  it('keep the focus ring at 3:1 or more against every background, in both themes (WCAG 2.1 1.4.11)', () => {
    for (const tokens of [LIGHT, DARK]) {
      const ring = hex('focus-ring', tokens)
      const faint = ['background', 'surface', 'bg-selected'].filter((bg) => contrast(ring, hex(bg, tokens)) < 3)
      expect(faint).toEqual([])
    }
  })
})

describe('names of 0.1.16', () => {
  it('draws the edge of a form control at 3:1 or more on the surfaces it sits on, in both themes (WCAG 2.1 AA, 1.4.11)', () => {
    for (const tokens of [LIGHT, DARK]) for (const bg of ['background', 'surface', 'bg-selected']) expect(contrast(hex('border-control', tokens), hex(bg, tokens)), bg).toBeGreaterThanOrEqual(3)
  })

  it('writes text-muted, text-fg-2 and text-faint, the first two at 4.5:1 or more', () => {
    const theme = readFileSync(join(styles, 'theme.css'), 'utf8')
    const of = (name: string) => new RegExp(`--color-${name}: var\\(--vet-([\\w-]+)\\);`).exec(theme)?.[1] ?? ''
    for (const tokens of [LIGHT, DARK]) for (const name of ['muted', 'fg-2']) expect(contrast(hex(of(name), tokens), hex('surface', tokens)), name).toBeGreaterThanOrEqual(4.5)
    expect(of('faint')).toBe('text-faint')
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
    for (const bg of ['background', 'surface', 'bg-selected']) expect(luminance(hex('sidebar-bg', DARK))).toBeLessThan(luminance(hex(bg, DARK)))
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

/** Every rule of a stylesheet with its declarations; a rule inside @media carries the query. */
function rulesOf(css: string): { media: string; sel: string; set: Record<string, string> }[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const out: { media: string; sel: string; set: Record<string, string> }[] = []
  const walk = (from: number, to: number, media: string) => {
    let head = ''
    for (let i = from; i < to; i++) {
      if (text[i] === ';') head = ''
      else if (text[i] !== '{') head += text[i]
      else {
        let depth = 1
        let end = i + 1
        for (; depth; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0
        const sel = head.trim().replace(/\s+/g, ' ')
        if (/^@(media|supports)/.test(sel)) walk(i + 1, end - 1, sel)
        else {
          const set: Record<string, string> = {}
          // a `;` inside url("data:...") or a bracket is part of the value
          for (const line of text.slice(i + 1, end - 1).match(/(?:"[^"]*"|'[^']*'|\([^()]*\)|[^;"'])+/g) ?? []) {
            const colon = line.indexOf(':')
            if (colon > 0) set[line.slice(0, colon).trim()] = line.slice(colon + 1).trim().replace(/\s+/g, ' ')
          }
          out.push({ media, sel, set })
        }
        head = ''
        i = end - 1
      }
    }
  }
  walk(0, text.length, '')
  return out
}

describe('the look "glass"', () => {
  const rules = rulesOf(tokensCss)
  /** The codes of a rule: its colours and aliases; a tint mixed on the glass is left to the eye. */
  const codes = (selector: string) => readTokens(block(selector).replace(/--vet-[\w-]+:\s*(?:color-mix|linear-gradient|radial-gradient)[^;]*;/g, ''))
  const light = new Map([...LIGHT, ...codes(":root[data-look='glass']")])
  const dark = new Map([...DARK, ...codes(":root[data-look='glass']"), ...codes(":root[data-look='glass'][data-theme='dark']")])

  it('leaves every token as it was in 0.1.19 while the attribute is not set, in both themes', () => {
    const before = JSON.parse(readFileSync(join(styles, 'tokens-0.1.19.json'), 'utf8')) as ReturnType<typeof rulesOf>
    expect(rules.filter((rule) => !rule.sel.includes('[data-look'))).toEqual(before)
  })

  it('keeps 4.5:1 for the text pairs', () => {
    expect(lowContrast(light).map(({ fg, bg }) => `${fg} on ${bg}`)).toEqual([])
  })

  it('keeps the initials of a person at 5.5:1 on their disc, in both themes', () => {
    const low: string[] = []
    for (const [theme, tokens] of [['light', light], ['dark', dark]] as const) {
      for (let tone = 1; tone <= 36; tone++) {
        const ratio = contrast(hex(`person-${tone}`, tokens), hex(`person-${tone}-bg`, tokens))
        if (ratio < 5.5) low.push(`${theme} ${tone}: ${ratio.toFixed(2)}`)
      }
    }
    expect(low).toEqual([])
  })

  it('reads what is chosen, a choice of a tray, a tab and the head of a table at 4.5:1, at rest and under the pointer', () => {
    const pairs = [['button-text', 'pick'], ['button-text', 'pick-hover'], ['tray-text', 'tray'], ['tray-text', 'tray-hover'], ['button-text', 'tray-hover'], ['button-text', 'tray-on'],
      ['tab-text', 'page-base'], ['button-text', 'hover'], ['button-text', 'row-chosen'], ['button-text', 'row-chosen-hover'], ['link-row', 'row-chosen'], ['link-row', 'row-chosen-hover'], ['link-row', 'row-hover']]
    for (const [theme, tokens] of [['light', light], ['dark', dark]] as const) {
      const low = pairs.map(([fg, bg]) => ({ pair: `${fg} on ${bg}`, ratio: contrast(hex(fg!, tokens), hex(bg!, tokens)) })).filter(({ ratio }) => ratio < 4.5)
      expect(low, theme).toEqual([])
      // The line that says "chosen" is a mark of 3:1 on its own ground and on the page (WCAG 2.1 1.4.11).
      for (const [line, bg] of [['pick-line', 'pick'], ['pick-line', 'page-base'], ['tab-line', 'page-base']] as const) expect(contrast(hex(line, tokens), hex(bg, tokens)), `${theme} ${line}`).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(hex('head-text', light), hex('glass-head', light))).toBeGreaterThanOrEqual(4.5)
  })

  it('has chart series that are marks of 3:1 on a card in both themes', () => {
    for (const tokens of [light, dark]) for (let n = 1; n <= 6; n++) expect(contrast(hex(`chart-${n}`, tokens), hex('surface', tokens))).toBeGreaterThanOrEqual(3)
  })
})

it('a pane of the look "glass" with a fixed colour has one for dark too', () => {
  const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
  const dark = css.slice(css.indexOf(":root[data-look='glass'][data-theme='dark'] {"))
  const light = css.slice(css.indexOf(":root[data-look='glass'] {"), css.indexOf(":root[data-look='glass'][data-theme='dark'] {"))
  const fixed = [...light.matchAll(/(--vet-(?:glass|tray|pick|tab|row|link|head)[\w-]*): #/g)].map((match) => match[1]!)
  expect(fixed.length).toBeGreaterThan(10)
  expect(fixed.filter((name) => !dark.includes(`${name}:`))).toEqual([])
})
