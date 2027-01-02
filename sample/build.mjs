/*
 * The element set on one page, as one file that opens without a server:
 *
 *   node sample/build.mjs <out.html> [--fonts <folder of @fontsource/be-vietnam-pro/files>] [--menu <menu.ts>]
 *
 * Without `--fonts` the page takes the font of the machine; `--menu` shows other entries in the menu than the made-up ones.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'
import { build } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const source = resolve(here, '../src')
const option = (name) => (process.argv.includes(name) ? resolve(process.argv[process.argv.indexOf(name) + 1]) : undefined)
const out = resolve(process.argv[2] ?? 'sample.html')
const menu = option('--menu') ?? join(here, 'menu.ts')
const fonts = option('--fonts')
const tailwind = createRequire(import.meta.url).resolve('tailwindcss/index.css')

const files = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)).map((entry) => join(entry.parentPath, entry.name))
const words = [...files(source), ...files(here)].flatMap((file) => readFileSync(file, 'utf8').split(/[\s"'`]+/))
const compiler = await compile(readFileSync(join(source, 'styles/theme.css'), 'utf8'), {
  base: join(source, 'styles'),
  loadStylesheet: async (id, base) => {
    const path = id === 'tailwindcss' ? tailwind : resolve(base, id)
    return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
  },
})
const css = compiler.build([...new Set(words)])
// The same rules once more, with classes in place of the pointer and the keyboard, so a picture shows those states too.
const forced = css.replaceAll(':hover', '.is-hover').replaceAll(':focus-visible', '.is-focus').replaceAll(':active', '.is-press').replaceAll('@media (hover.is-hover)', '@media all').replaceAll('(hover: hover)', 'all')

const { transform } = createRequire(createRequire(import.meta.url).resolve('vite'))('lightningcss')
const styles = [css, forced].map((code) => String(transform({ filename: 'sheet.css', code: Buffer.from(code), minify: true }).code))

const packed = await build({
  configFile: false,
  logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: { '@sample/menu': menu }, dedupe: ['lucide-react'] },
  build: { write: false, cssMinify: true, assetsInlineLimit: 1e9, rollupOptions: { input: join(here, 'index.tsx'), output: { format: 'iife' } } },
})
const script = [packed].flat().flatMap((part) => part.output).find((part) => part.type === 'chunk').code

const RANGES = {
  vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
}
const faces = fonts
  ? Object.entries(RANGES).flatMap(([set, range]) =>
      [400, 500, 600, 700].map((weight) => {
        const data = readFileSync(join(fonts, `be-vietnam-pro-${set}-${weight}-normal.woff2`)).toString('base64')
        return `@font-face{font-family:'Be Vietnam Pro';font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2');unicode-range:${range}}`
      }),
    ).join('')
  : ''
writeFileSync(
  out,
  `<!doctype html><html lang="vi" data-look="glass" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bộ element</title><style>${faces}</style><style>${styles[0]}</style><style>${styles[1]}</style></head><body><div id="root"></div><script>${script.replaceAll('</script', '<\\/script')}</script></body></html>`,
)
console.log(`${out}: styles ${styles[0].length} bytes`)
