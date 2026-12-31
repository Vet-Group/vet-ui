/*
 * The look "glass" and the series colours that go with it. Everything here waits for <html data-look="glass">: set the
 * attribute before the first render (index.html, as data-theme); without it the shared parts are drawn as before.
 *
 * The library knows six neutral series (the chart tokens; red and orange keep their meaning and are not among them).
 * Which series a title, a path or a name has is the app's to say, in one call: `setupLook`.
 */
import type { LucideIcon } from 'lucide-react'
import { watchPageMarks } from './page-marks'

export const isGlass = (): boolean => typeof document !== 'undefined' && document.documentElement.dataset.look === 'glass'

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

const PLATFORMS: [RegExp, number][] = [
  [/amazon/i, 6],
  [/shopify/i, 2],
  [/etsy/i, 5],
  [/tiktok/i, 4],
  [/ebay/i, 1],
  [/walmart/i, 3],
]

/** The series of the platform a text names ("Demo Mugs (Etsy)"); none when it names none. */
export const platformSeries = (text: string): number | undefined => PLATFORMS.find(([match]) => match.test(text))?.[1]

/** The series of one value of a kind (a product group): the same value always gets the same one. */
export function kindSeries(value: string): number {
  let sum = 0
  for (const letter of value) sum = (sum * 31 + letter.codePointAt(0)!) % 997
  return (sum % 6) + 1
}
