// Checks run by release.yml on a tag `vX.Y.Z`, before the tarball is packed.
//   node scripts/release-checks.mjs vX.Y.Z
// 1. The tag names the version in package.json.
// 2. A patch (same major.minor as the previous tag) keeps the peer set and removes no export: a consumer that
//    takes a patch must never need a change of its own. Anything else is a 0.minor, which has no such rule.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SEMVER = /^v(\d+)\.(\d+)\.(\d+)$/

const parse = (tag) => SEMVER.exec(tag)?.slice(1).map(Number)

/** Negative when a < b. */
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

/** The highest tag below `tag`, or undefined for the first release. */
export function previousTag(tag, tags) {
  const current = parse(tag)
  return tags
    .filter((t) => parse(t) && compare(parse(t), current) < 0)
    .sort((a, b) => compare(parse(b), parse(a)))[0]
}

/** What a patch release may not do, as a list of sentences; empty when the release is allowed. */
export function patchProblems(previous, next) {
  const problems = []
  const before = previous.peerDependencies ?? {}
  const after = next.peerDependencies ?? {}
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[name] !== after[name]) problems.push(`peer ${name}: ${before[name] ?? 'none'} -> ${after[name] ?? 'none'}`)
  }
  for (const key of Object.keys(previous.exports ?? {})) {
    if (!(key in (next.exports ?? {}))) problems.push(`export ${key} was removed`)
  }
  return problems
}

function main(tag) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  if (!parse(tag)) throw new Error(`tag "${tag}" is not vX.Y.Z`)
  if (tag !== `v${pkg.version}`) throw new Error(`tag ${tag} does not match package.json version ${pkg.version}`)

  const tags = execFileSync('git', ['tag', '--list', 'v*'], { encoding: 'utf8' }).split('\n').filter(Boolean)
  const previous = previousTag(tag, tags)
  if (!previous) return console.log(`${tag}: first release, nothing to compare.`)

  const [major, minor] = parse(tag)
  const [previousMajor, previousMinor] = parse(previous)
  if (major !== previousMajor || minor !== previousMinor) {
    return console.log(`${tag}: a new minor after ${previous}, the patch rules do not apply.`)
  }
  const old = JSON.parse(execFileSync('git', ['show', `${previous}:package.json`], { encoding: 'utf8' }))
  const problems = patchProblems(old, pkg)
  if (problems.length > 0) throw new Error(`${tag} is a patch of ${previous} but it changes the contract:\n  ${problems.join('\n  ')}`)
  console.log(`${tag}: a patch of ${previous}, same peers, no export removed.`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv[2] ?? '')
  } catch (error) {
    console.error(`::error::${error.message}`)
    process.exit(1)
  }
}
