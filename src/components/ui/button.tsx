import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '../../lib/cn'

const ACCENT = 'border border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover'
// The look "glass" draws this one navy (`btn-lead` in theme.css); without the look it is the red of `primary`.
const LEAD = `btn-lead ${ACCENT}`
// What is chosen, and the action of a small panel: the ground of information under dark words.
const INK = 'border border-navy-100 bg-navy-100 font-semibold text-heading hover:border-navy-200 hover:bg-navy-200'
const PLAIN = 'border border-control-line bg-surface text-heading hover:bg-selected'
const DANGER = 'border border-danger-bg bg-danger-bg text-danger-strong hover:border-danger-line'
const QUIET = 'btn-quiet border border-transparent bg-transparent text-link hover:text-link hover:underline'

/**
 * Buttons of the Workspace: 8px corners and a thin line. The kind says what a press does. `lead` is the main action of a part
 * of the screen when its result can be changed again: open, add, search, run, save. `primary` (also `accent`, and `default` in
 * the names of shadcn/ui) is the red of VET for what finishes a step or goes out to others: approve, send, lock, pay. At most
 * one of the two stands in an area or a dialog. `ink` is a chosen option of a toggle; `secondary` the rest; `ghost` words in
 * the colour of a link, for a light action; `danger` the one that destroys, on a pale red, never a solid one (GD-05.6).
 */
const button = cva(
  'btn inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium transition-colors [&_svg]:pointer-events-none [&_svg]:shrink-0 disabled:cursor-not-allowed disabled:border-divider disabled:bg-divider disabled:text-fg disabled:no-underline',
  {
    variants: {
      variant: {
        accent: ACCENT,
        primary: ACCENT,
        lead: LEAD,
        ink: INK,
        secondary: PLAIN,
        ghost: QUIET,
        danger: DANGER,
        // The names of shadcn/ui, used by the order page: the main action, the others, and the one that destroys.
        default: ACCENT,
        outline: PLAIN,
        destructive: DANGER,
      },
      size: {
        // 32px on a desk only; a thumb gets 44px (GD-05.3, TN-15.4).
        sm: 'h-8 px-2.5 text-label mobile:h-control-touch',
        md: 'h-control px-3 text-sm mobile:h-control-touch',
        // 44px on every screen: a button meant for the thumb.
        lg: 'h-11 px-4 text-base',
        // 40px on a desk (V3), 44px to touch on a phone.
        touch: 'h-control px-3 text-sm leading-5 mobile:h-control-touch mobile:text-base',
        icon: 'size-control mobile:size-control-touch',
      },
    },
    compoundVariants: [
      { variant: 'ghost', size: 'icon', class: 'text-icon hover:bg-selected hover:text-heading hover:no-underline' },
    ],
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {
  ref?: Ref<HTMLButtonElement>
  asChild?: boolean
  /** The action is running: a spinner in the button, which takes no second press (GD-05.4, TN-09.5). */
  loading?: boolean
  /** The main action of the screen: on a phone it stays at the foot of the window, over the page (V5.1 GD-09). */
  main?: boolean
}

export function Button({ className, variant, size, asChild, type = 'button', loading = false, main = false, disabled, children, ...rest }: ButtonProps) {
  // `data-danger` lets a theme colour what destroys by its meaning, not by a class.
  const props = { ...(main ? { 'data-main': '' } : {}), ...(variant === 'danger' || variant === 'destructive' ? { 'data-danger': '' } : {}), ...rest }
  const classes = cn(button({ variant, size }), variant !== 'ghost' && 'hover:no-underline', className)
  if (asChild) {
    return (
      <Slot className={classes} {...(disabled === undefined ? {} : { disabled })} {...props}>
        {children}
      </Slot>
    )
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  )
}
