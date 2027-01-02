import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '../../lib/cn'

/**
 * Buttons (`.btn` in styles/elements.css): a round fill with the light on its edge, no line. The kind says what a press does.
 * `lead` is the main action of a part of the screen when its result can be changed again: open, add, search, run, save; it is
 * navy. `primary` (also `accent`, and `default` in the names of shadcn/ui) is the red of VET for what finishes a step or goes
 * out to others: approve, send, lock, pay. At most one of the two stands in an area or a dialog. `ink` is a chosen option of
 * a toggle; `secondary` the rest; `ghost` words alone, for a light action; `danger` the one that destroys, on a pale red,
 * never a solid one (GD-05.6).
 */
const button = cva(
  'btn inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        accent: 'btn-main',
        primary: 'btn-main',
        lead: 'btn-lead',
        ink: 'btn-pick',
        secondary: '',
        ghost: 'btn-quiet',
        danger: 'btn-remove',
        // The names of shadcn/ui, used by the order page: the main action, the others, and the one that destroys.
        default: 'btn-main',
        outline: '',
        destructive: 'btn-remove',
      },
      size: {
        // 32px on a desk only; a thumb gets 44px (GD-05.3, TN-15.4).
        sm: 'h-8 px-3 text-label mobile:h-control-touch',
        md: 'h-control px-4 text-sm mobile:h-control-touch',
        // 44px on every screen: a button meant for the thumb.
        lg: 'h-11 px-5 text-base',
        // 40px on a desk (V3), 44px to touch on a phone.
        touch: 'h-control px-4 text-sm leading-5 mobile:h-control-touch mobile:text-base',
        icon: 'size-control mobile:size-control-touch',
      },
    },
    compoundVariants: [{ variant: 'ghost', size: 'icon', class: 'text-icon' }],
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
  const props = main ? { ...rest, 'data-main': '' } : rest
  const classes = cn(button({ variant, size }), className)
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
