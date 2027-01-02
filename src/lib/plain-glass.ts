const KEY = 'vet.plain'

/** A picture the processor alone would have to draw: no graphics card, or one the browser does not use. */
function drawnBySoftware(): boolean {
  const canvas = document.createElement('canvas')
  const picture = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true })
  picture?.getExtension('WEBGL_lose_context')?.loseContext()
  return picture === null
}

/**
 * Solid bars in place of glass, and a plain ground, on a weak machine: `data-plain` on <html> (styles/tokens.css). Call it once before the first
 * render. What is known without a question (the memory, the processor, the answer of the last visit) is used at once; the
 * graphics card is asked about after the page is drawn, and the answer is kept for the next visits.
 */
export function setupPlainGlass(): void {
  const page = document.documentElement
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number }
  let kept: string | null = null
  try {
    kept = localStorage.getItem(KEY)
  } catch {
    // A browser that keeps nothing is asked each time.
  }
  const weak = (deviceMemory !== undefined && deviceMemory <= 4) || (navigator.hardwareConcurrency || 8) <= 2
  page.toggleAttribute('data-plain', weak || kept === '1')
  if (weak || kept !== null) return
  setTimeout(() => {
    const plain = drawnBySoftware()
    page.toggleAttribute('data-plain', plain)
    try {
      localStorage.setItem(KEY, plain ? '1' : '0')
    } catch {
      // As above.
    }
  }, 2000)
}
