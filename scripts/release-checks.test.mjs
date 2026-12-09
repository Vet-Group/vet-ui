import { describe, expect, it } from 'vitest'
import { patchProblems, previousTag } from './release-checks.mjs'

const base = { peerDependencies: { react: '^19.3.0', clsx: '^2.1.1' }, exports: { '.': './src/index.ts', './theme.css': './src/styles/theme.css' } }

describe('previousTag', () => {
  it('is the highest tag below the new one, by number and not by text', () => {
    expect(previousTag('v0.1.10', ['v0.1.0', 'v0.1.9', 'v0.1.2', 'v0.2.0'])).toBe('v0.1.9')
    expect(previousTag('v0.2.0', ['v0.1.0', 'v0.1.9'])).toBe('v0.1.9')
  })

  it('is nothing for the first release, and ignores tags that are not versions', () => {
    expect(previousTag('v0.1.0', ['v0.1.0', 'v0.0.9-rc1', 'latest'])).toBeUndefined()
  })
})

describe('patchProblems', () => {
  it('allows added exports and an unchanged peer set', () => {
    expect(patchProblems(base, { ...base, exports: { ...base.exports, './extra': './src/extra.ts' } })).toEqual([])
  })

  it('fails a removed export', () => {
    expect(patchProblems(base, { ...base, exports: { '.': './src/index.ts' } })).toEqual(['export ./theme.css was removed'])
  })

  it('fails a changed, added or removed peer', () => {
    expect(patchProblems(base, { ...base, peerDependencies: { react: '^19.4.0', clsx: '^2.1.1' } })).toEqual(['peer react: ^19.3.0 -> ^19.4.0'])
    expect(patchProblems(base, { ...base, peerDependencies: { ...base.peerDependencies, swr: '^2.5.1' } })).toEqual(['peer swr: none -> ^2.5.1'])
    expect(patchProblems(base, { ...base, peerDependencies: { react: '^19.3.0' } })).toEqual(['peer clsx: ^2.1.1 -> none'])
  })
})
