import { useCallback, useRef } from 'react'

/**
 * For a layer whose closing plays before it leaves the page. From the moment it closes it takes no key and no click: a second
 * Enter would press a button of a layer that is going away. With `giveBack` the focus also goes back at once to what had it
 * when the layer opened, so what is typed next is not lost; Radix gives it back only once the closing has played.
 */
export function useClosingLayer({ giveBack = false } = {}) {
  const gaveBack = useRef(false)
  const layerRef = useCallback((layer: HTMLElement | null) => {
    if (!layer) return
    gaveBack.current = false
    const opener = document.activeElement
    const watch = new MutationObserver(() => {
      const closed = layer.dataset.state === 'closed'
      gaveBack.current = false
      if (closed && giveBack && layer.contains(document.activeElement) && opener instanceof HTMLElement && opener !== document.body && opener.isConnected && !layer.contains(opener)) {
        opener.focus({ preventScroll: true })
        gaveBack.current = document.activeElement === opener
      }
      layer.inert = closed
    })
    watch.observe(layer, { attributeFilter: ['data-state'] })
    return () => watch.disconnect()
  }, [giveBack])
  return {
    /** For the `ref` of the layer. */
    layerRef,
    /** For `onCloseAutoFocus`, after the one of the screen: who moved on in the meantime is not called back. */
    onCloseAutoFocus: (event: Event) => {
      if (gaveBack.current) event.preventDefault()
    },
  }
}
