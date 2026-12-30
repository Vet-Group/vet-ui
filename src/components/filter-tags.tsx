import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { Button, type ButtonProps } from './ui/button'

/** The one words for taking every filter away. */
export function ClearFiltersButton({ onClick, size = 'sm', variant = 'ghost', ...props }: ButtonProps) {
  return (
    <Button size={size} variant={variant} onClick={onClick} {...props}>
      Xoá lọc
    </Button>
  )
}

export interface FilterChip {
  key: string
  label: string
  onRemove: () => void
}

/** The filters in force as chips, each with its "×", and the button that takes them all away. Nothing while none is on. */
export function FilterTags({ tags, onClearAll, className }: { tags: FilterChip[]; onClearAll: () => void; className?: string }) {
  if (tags.length === 0) return null
  return (
    <div role="group" aria-label="Lọc đang bật" className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {tags.map((tag) => (
        <span key={tag.key} className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-pill border border-[var(--vet-control-line,var(--vet-border))] bg-surface pr-1 pl-2.5 text-sm text-fg mobile:min-h-10">
          <span className="truncate">{tag.label}</span>
          <button
            type="button"
            aria-label={`Bỏ lọc ${tag.label}`}
            onClick={tag.onRemove}
            className="grid size-6 shrink-0 place-items-center rounded-full text-secondary hover:bg-selected hover:text-heading mobile:size-8"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <ClearFiltersButton onClick={onClearAll} />
    </div>
  )
}
