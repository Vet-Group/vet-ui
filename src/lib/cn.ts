import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge with the names theme.css gives the tokens, so `cn('text-heading', 'text-page')` keeps both (a colour
 * and a size) and `cn('h-control', 'h-8')` keeps the last height.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['md', 'page', 'metric', 'input-touch'],
      radius: ['icon', 'control', 'card', 'dialog', 'pill'],
      shadow: ['dropdown', 'modal', 'card', 'raised', 'pop', 'sheet', 'sheet-bottom'],
      spacing: ['control', 'control-touch', 'row', 'table-header', 'topbar', 'sidebar', 'sidebar-collapsed', 'page'],
    },
  },
})

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs))
