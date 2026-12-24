import { useEffect } from 'react'

export const UNSAVED_QUESTION = 'Bạn chưa lưu những gì vừa nhập. Rời màn này thì phần đó sẽ mất.'

/**
 * Asks before the person leaves with something typed and not saved (V5.1 TN-09.4): closing or reloading the tab, and a
 * click on a link of the Workspace, the menu included. `dirty` is the form's own answer to "did anything change".
 */
export function useUnsavedWarning(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) return
      if (link.origin === window.location.origin && link.pathname === window.location.pathname) return
      if (window.confirm(UNSAVED_QUESTION)) return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('beforeunload', onUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])
}
