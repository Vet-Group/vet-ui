import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'
import { isGlass } from './colours'

/**
 * tailwind-merge with the names theme.css gives the tokens, so `cn('text-heading', 'text-page')` keeps both (a colour
 * and a size) and `cn('h-control', 'h-8')` keeps the last height.
 */
const mergeWith = (sizes: string[]) =>
  extendTailwindMerge({
    extend: {
      theme: {
        text: sizes,
        radius: ['icon', 'control', 'card', 'dialog', 'pill'],
        shadow: ['dropdown', 'modal', 'card', 'raised', 'pop', 'sheet', 'sheet-bottom'],
        spacing: ['control', 'control-touch', 'row', 'table-header', 'topbar', 'sidebar', 'sidebar-collapsed', 'page'],
      },
    },
  })

const SIZES = ['md', 'page', 'metric', 'input-touch']
const twMerge = mergeWith(SIZES)
/* `text-label` is a size too, but told so only in the look "glass": without it the merge stays as it was. */
const glassMerge = mergeWith(['label', ...SIZES])

export const cn = (...inputs: ClassValue[]): string => (isGlass() ? glassMerge : twMerge)(clsx(inputs))
