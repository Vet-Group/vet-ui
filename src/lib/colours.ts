/*
 * The series colours and the marks an app gives to names.
 *
 * The library knows six neutral series (the chart tokens; red and orange keep their meaning and are not among them).
 * Which series a title, a path or a name has is the app's to say, in one call: `setupLook`.
 */
import type { LucideIcon } from 'lucide-react'
import { watchPageMarks } from './page-marks'

/** The kind of step a status tag says. */
export type Step = 'new' | 'doing' | 'wait' | 'off'

/** What an app says about one name or one address. No series is the neutral grey; no icon is the plain one. */
export interface Mark {
  series?: number
  icon?: LucideIcon
}

export interface LookRules {
  /** The mark of a name: the title of a screen, the label of a ranked row. */
  markOf?: (name: string) => Mark | undefined
  /** The mark of an address, for a title that `markOf` does not know. */
  markOfPath?: (path: string) => Mark | undefined
  /** The step a status tag says in these words; none keeps its tone. */
  stepOf?: (words: string) => Step | undefined
  /** The words of a button that is beside the work of a row: it stays quiet until the row is pointed at. */
  sideAction?: RegExp
  /** The words of a cell that has nothing in it, besides a dash. */
  emptyCell?: RegExp
}

let rules: LookRules = {}

/** Once, before the first render. A second call replaces the first. */
export function setupLook(next: LookRules): void {
  rules = next
  watchPageMarks()
}

export const lookRules = (): LookRules => rules
