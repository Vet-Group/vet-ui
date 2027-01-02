import type { ComponentProps } from 'react'

/**
 * The browser's own tick box or round choice in the look of the set, for a form that reads `event.target.checked` or a native radio
 * group. Its words beside it in one `label`; as a pane: `Option`; in a table: `Checkbox`.
 */
export function Tick({ type = 'checkbox', ...props }: Omit<ComponentProps<'input'>, 'type'> & { type?: 'checkbox' | 'radio' }) {
  return <input type={type} {...props} />
}
