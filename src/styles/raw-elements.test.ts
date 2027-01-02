import { Linter } from 'eslint'
import tseslint from 'typescript-eslint'
import { expect, it } from 'vitest'
// @ts-expect-error untyped module
import { noRawElements } from '../../eslint-rules/no-raw-elements.js'

const found = (code: string) =>
  new Linter()
    .verify(
      `export const a = ${code}`,
      [{ files: ['**/*.tsx'], languageOptions: { parser: tseslint.parser as never, parserOptions: { ecmaFeatures: { jsx: true } } }, plugins: { vet: { rules: { raw: noRawElements as never } } }, rules: { 'vet/raw': 'error' } }],
      'a.tsx',
    )
    .map((entry) => entry.messageId ?? entry.message)

it.each([
  '<button type="button">x</button>',
  '<button className={cn("p-1", on && "p-2")}>x</button>',
  '<button className={on ? tabClass(on) : "p-1"}>x</button>',
  '<input />',
  '<input type="checkbox" />',
  '<input type={kind} />',
  '<select><option /></select>',
  '<textarea />',
  '<table />',
])('refuses %s', (code) => expect(found(code)).toEqual(['raw']))

it.each(['<div role="dialog" />', '<div role="tablist" />', '<span role="tab" />'])('refuses %s', (code) => expect(found(code)).toEqual(['role']))

it.each(['<div className="rounded-card border border-line p-2" />', '<div className={`border rounded-card ${x}`} />'])('refuses %s', (code) => expect(found(code)).toEqual(['card']))

it.each([
  '<Button>x</Button>',
  '<Press onClick={open}>x</Press>',
  '<button role="tab" className={tabClass(on)}>x</button>',
  '<button className={cn(chipClass(on), "p-1")}>x</button>',
  '<label className={optionClass}><Tick /></label>',
  '<input type="file" className="sr-only" />',
  '<input type="hidden" />',
  '<Dialog role="dialog" />',
  '<div className="rounded-card border-b-2" />',
  '<div className="vet-card" />',
])('lets %s pass', (code) => expect(found(code)).toEqual([]))
