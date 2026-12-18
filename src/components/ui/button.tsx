import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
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
}

export function Button({ className, variant, size, asChild, type = 'button', ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button'
  return <Component type={asChild ? undefined : type} className={cn(button({ variant, size }), className)} {...props} />
}
