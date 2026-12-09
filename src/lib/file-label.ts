/** How long a plain file name may be before the middle is cut out. */
const PLAIN_MAX = 36
/** The same for a name that holds a hash or a UUID, which says nothing to read. */
const HASHED_MAX = 28
/** A run of hex digits and dashes this long is a hash or a UUID, not words. */
const HASH_RUN = /[0-9a-f-]{24,}/i
const NAS_STORED = /^nas-[0-9a-f]{64}\.(\w+)$/i
const EXTENSION = /\.[A-Za-z0-9]{1,5}$/

/** `abc…xyz.jpg`: the ends of the name and its extension, `max` characters in all. */
function cutMiddle(name: string, max: number): string {
  if (name.length <= max) return name
  const ext = EXTENSION.exec(name)?.[0] ?? ''
  const stem = name.slice(0, name.length - ext.length)
  const room = Math.max(2, max - ext.length - 1)
  const head = Math.ceil(room / 2)
  const tail = Math.floor(room / 2)
  return `${stem.slice(0, head)}…${stem.slice(stem.length - tail)}${ext}`
}

/**
 * A file name as a screen shows it. `short` is read at a glance; `full` is the name without its query (`?v=…`), for the
 * tooltip. A file stored from the NAS under its hash (`nas-<64 hex>.png`) says only where it came from.
 */
export function fileLabel(name: string): { short: string; full: string } {
  const full = name.split('?')[0] ?? name
  const stored = NAS_STORED.exec(full)
  if (stored) return { short: `NAS · ${stored[1]!.toLowerCase()}`, full }
  return { short: cutMiddle(full, HASH_RUN.test(full) ? HASHED_MAX : PLAIN_MAX), full }
}
