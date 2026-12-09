import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const src = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const roots = [src]

/** The source files people's words come from: tests and generated types are not shown to anyone. */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name) || entry.name.endsWith('.generated.ts')) return []
    return [path]
  })
}

/** "item" or "items" as a word of its own; `items-center`, `item_code` and `item.sku` are code. */
const ITEM = /(?<![\w-])items?(?![\w-])/i
/** Vietnamese letters, or a space: a string of one word with neither is a key, a path or a class, not a sentence. */
const PROSE = /[\sà-ỹđ]/i
/**
 * The warehouse pages name the ERPNext DocType "Item" (a stock Item) by its name, which is not a line of an order.
 * Only the capitalised word after "có", as those pages say it, passes.
 */
const DOCTYPE_ITEM = /(?:[Cc]hưa|mà) có Item\b/g

/**
 * The text of every literal and every piece of JSX text a file holds, with where it starts. A string written as the
 * name of a property of an object (`{ 'Wrong Item': … }`, a code of the server) is a key nobody reads; its value,
 * an item of an array and a computed key are still read.
 */
function texts(file: string, code = readFileSync(file, 'utf8')): { line: number; text: string }[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: { line: number; text: string }[] = []
  const add = (node: ts.Node, text: string) => found.push({ line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text })
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return
    // `new Error('…')` guards a state the screen never reaches; its English words are for developers.
    if (ts.isNewExpression(node) && node.expression.getText(source) === 'Error') return
    if (ts.isStringLiteral(node) && ts.isPropertyAssignment(node.parent) && node.parent.name === node) return
    if (ts.isJsxText(node)) add(node, ` ${node.text} `)
    else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) add(node, node.text)
    else if (ts.isTemplateExpression(node)) add(node, [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join('${}'))
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

describe('words people read', () => {
  it('call a line of an order "mặt hàng", never "item"', () => {
    // Most files never write the word: parsing only those that do keeps the test within its time on a slow runner.
    const left = roots.flatMap(sources).flatMap((file) => {
      const code = readFileSync(file, 'utf8')
      if (!ITEM.test(code)) return []
      return texts(file, code)
        .filter(({ text }) => PROSE.test(text) && ITEM.test(text.replace(DOCTYPE_ITEM, '')))
        .map(({ line, text }) => `${relative(resolve(src, '..'), file)}:${line}: ${text.trim()}`)
    })
    expect(left).toEqual([])
  })

  it('pass a code of the server written as the key of an object, and still read every other string', () => {
    const code = `const tones = { 'Wrong Item': 'Một item', other: ['Hai item'], ['Ba ' + 'item']: 1 }`
    const read = texts('sample.ts', code).map(({ text }) => text)

    expect(read).not.toContain('Wrong Item')
    expect(read).toEqual(expect.arrayContaining(['Một item', 'Hai item', 'Ba ', 'item']))
  })
})
