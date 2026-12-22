import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

const ACCENT = 'border border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover'
const INK = 'border border-ink bg-ink text-on-ink hover:border-ink-hover hover:bg-ink-hover'
const PLAIN = 'border border-line bg-surface text-fg hover:bg-selected'
const DANGER = 'border border-line bg-surface text-danger-strong hover:border-danger-line hover:bg-danger-bg'

/**
 * Buttons of the Workspace: 8px corners, a thin line, no shadow. `primary` (also `accent`, and `default` in the names of
 * shadcn/ui) is the red of VET for the one action a screen or a dialog leads to; `ink` is a chosen option of a toggle;
 * `secondary` the rest; `ghost` a quiet one; `danger` the one that destroys.
 */
const button = cva(
  'inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium transition-colors [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:no-underline disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        accent: ACCENT,
        primary: ACCENT,
        ink: INK,
        secondary: PLAIN,
        ghost: 'border border-transparent bg-transparent text-fg-2 hover:bg-selected hover:text-fg',
        danger: DANGER,
        // The names of shadcn/ui, used by the order page: the main action, the others, and the one that destroys.
        default: ACCENT,
        outline: PLAIN,
        destructive: DANGER,
      },
      size: {
        sm: 'h-[30px] px-2.5 text-[12.5px]',
        md: 'h-9 px-3.5 text-[13.5px]',
        // 44px on every screen: a button meant for the thumb.
        lg: 'h-11 px-[18px] text-[14.5px]',
        // 36px on a desk, 44px to touch on a phone.
        touch: 'h-9 px-3.5 text-[13.5px] mobile:h-11 mobile:px-4 mobile:text-sm',
        icon: 'size-9 mobile:size-11',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {
  asChild?: boolean
  /** Under way: a spinner over the label, disabled and `aria-busy`, at the same width. Ignored with `asChild`. */
  loading?: boolean
}

// The label stays in the layout and in the name of the button; only its ink goes, so the spinner keeps the colour.
const BUSY = 'relative [-webkit-text-fill-color:transparent] [&>:not([data-spinner])]:opacity-0'

export function Button({ className, variant, size, asChild, type = 'button', loading, disabled, children, ...props }: ButtonProps) {
  if (asChild) {
    return (
      <Slot className={cn(button({ variant, size }), className)} {...(disabled === undefined ? {} : { disabled })} {...props}>
        {children}
      </Slot>
    )
  }
  return (
    <button
      type={type}
      className={cn(button({ variant, size }), loading && BUSY, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {children}
      {loading ? <LoaderCircle data-spinner="" className="absolute inset-0 m-auto size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
    </button>
  )
}
