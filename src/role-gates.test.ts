import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Who may do what is the role x feature matrix of the server (`feature_access`); a screen asks for a feature, never for a
// role. These are the patterns of the ROLE-GATE guard of the VET ERP repository (scripts/check_guards.py), run over this
// package's sources: a list of roles, a constant of roles, or a `.includes('VET ...')` in a component is a gate on roles.
const ROLE_NAME = String.raw`['"](VET [^'"]+|System Manager|Stock User|Stock Manager|Manufacturing User)['"]`
const ROLE_GATE_SPA = [
  // A list of roles on one line (spread included), or one role per line of a longer list.
  new RegExp(String.raw`\[[^\]]*` + ROLE_NAME),
  new RegExp(String.raw`^\s*` + ROLE_NAME + String.raw`,?\s*$`),
  new RegExp(String.raw`\bconst\s+[A-Z_]*ROLES?[A-Z_]*\s*=\s*` + ROLE_NAME),
  new RegExp(String.raw`\.(includes|has)\(\s*(` + ROLE_NAME + String.raw`|[A-Z_]*ROLES?[A-Z_]*\b)`),
]

/** The gates the package already holds when this test was moved here; a new one fails the test. */
const KNOWN = new Set([
  "src/lib/density.ts:8: const COMPACT_ROLES = ['VET CS', 'VET Operations']",
  "src/lib/role-preview.ts:6: export const PREVIEW_ROLE = 'System Manager'",
  'src/layout/session-context.tsx:25: const allowed = value.roles.includes(PREVIEW_ROLE)',
  "src/test-support/boot-support.ts:76: flags: { may_open_outbound: found.some((entry) => entry.outbound === true), edits_feature_matrix: roles.includes('System Manager') },",
])

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

function* sources(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* sources(path)
    else if (/\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)) yield path
  }
}

const gatesIn = (lines: string[]) => lines.flatMap((line, index) => (ROLE_GATE_SPA.some((p) => p.test(line)) ? [{ line, number: index + 1 }] : []))

describe('gates on roles (ROLE-GATE)', () => {
  it('finds no gate on a list of roles in a component or a helper beyond the known ones', () => {
    const found = [...sources(join(root, 'src'))].flatMap((file) =>
      gatesIn(readFileSync(file, 'utf8').split('\n')).map(({ line, number }) => `${relative(root, file).split(sep).join('/')}:${number}: ${line.trim()}`),
    )
    expect(found.filter((gate) => !KNOWN.has(gate))).toEqual([])
  })

  it('recognises the shapes of a gate on roles', () => {
    for (const code of [
      "const ROLES = ['VET Coordinator', 'System Manager']",
      "const CHANGE = [...CHOICE, 'VET Operations']",
      "const ROLES = [\n  'Stock User',\n]",
      "export const REPORT_ROLE = 'VET Coordinator'",
      "const lead = roles.includes('VET Operations Lead')",
      'const ok = roles.some((r) => OPEN_ROLES.has(r)) || roles.includes(REPORT_ROLE)',
    ]) {
      expect(gatesIn(code.split('\n')), code).not.toEqual([])
    }
  })

  it('lets a screen ask for a feature', () => {
    expect(gatesIn(["const ok = features.has('stock.page')", "const label = 'VET Workspace'"])).toEqual([])
  })
})
