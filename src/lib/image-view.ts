/** Squares behind a picture, so its transparent parts read as such on any theme. */
export const CHECKER = 'bg-[repeating-conic-gradient(#9ca3af_0_25%,#e5e7eb_0_50%)] bg-[length:16px_16px]'
/** A picture that fills a `relative` box and always shows whole: out of the flow, it cannot make the row of a grid box taller. */
export const FIT_IMAGE = 'absolute inset-0 size-full object-contain'

/** How far a picture is zoomed and moved in its box, in pixels from the middle of the box. */
export interface ImageView {
  scale: number
  x: number
  y: number
}

export const MIN_ZOOM = 1
export const MAX_ZOOM = 8
export const ZOOM_STEP = 1.25
/** The whole picture in the box. */
export const FIT_VIEW: ImageView = { scale: MIN_ZOOM, x: 0, y: 0 }

/** The picture never leaves the box: an edge may reach the edge of the box and no further, and at the fit nothing moves. */
function kept({ scale, x, y }: ImageView, width: number, height: number): ImageView {
  const limitX = (width * (scale - 1)) / 2
  const limitY = (height * (scale - 1)) / 2
  return { scale, x: Math.min(limitX, Math.max(-limitX, x)), y: Math.min(limitY, Math.max(-limitY, y)) }
}

/** Zooms to `scale` keeping still the point at (`pointX`, `pointY`) from the middle of a box of `width` by `height`. */
export function zoomAt(view: ImageView, scale: number, pointX: number, pointY: number, width: number, height: number): ImageView {
  const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale))
  const ratio = next / view.scale
  return kept({ scale: next, x: pointX - (pointX - view.x) * ratio, y: pointY - (pointY - view.y) * ratio }, width, height)
}

export function panBy(view: ImageView, dx: number, dy: number, width: number, height: number): ImageView {
  return kept({ scale: view.scale, x: view.x + dx, y: view.y + dy }, width, height)
}
