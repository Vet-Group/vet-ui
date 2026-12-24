import { Download, ImageOff, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from './ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter } from './ui/dialog'
import { cn } from '../lib/cn'
import { CHECKER, FIT_IMAGE, FIT_VIEW, MAX_ZOOM, MIN_ZOOM, panBy, ZOOM_STEP, zoomAt } from '../lib/image-view'

type Size = { width: number; height: number }
/** The box of a picture of this shape at its largest whole size in a box as wide as its parent and 70vh high. */
const fitted = ({ width, height }: Size) => ({ aspectRatio: `${width} / ${height}`, width: `min(100%, calc(70vh * ${width} / ${height}))` })

/** A button of the large view of a picture, such as "Duyệt file in" or "Trả lại" of a print file waiting to be taken. */
export interface ZoomAction {
  label: string
  onClick: () => void
  main?: boolean
  disabled?: boolean
}

/** The picture of the large view: it opens whole; the buttons and the wheel zoom it, and dragging moves it while zoomed. */
function ZoomableImage({ url, alt }: { url: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState(FIT_VIEW)
  const grabbed = useRef<{ x: number; y: number } | null>(null)
  const area = () => box.current?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 }
  const step = (scale: (current: number) => number) =>
    setView((current) => {
      const { width, height } = area()
      return zoomAt(current, scale(current.scale), 0, 0, width, height)
    })
  // React listens to the wheel passively, and only a listener of our own may keep the dialog from scrolling.
  useEffect(() => {
    const element = box.current
    if (!element) return undefined
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { left, top, width, height } = element.getBoundingClientRect()
      const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
      setView((current) => zoomAt(current, current.scale * factor, event.clientX - left - width / 2, event.clientY - top - height / 2, width, height))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])
  const zoomed = view.scale > MIN_ZOOM
  // The checks that show what is see-through sit under the picture only, never in the room left beside a narrow one.
  const [loaded, setLoaded] = useState<{ url: string; size: Size } | null>(null)
  const size = loaded?.url === url ? loaded.size : null
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <Button size="sm" aria-label="Thu nhỏ" title="Thu nhỏ" disabled={!zoomed} onClick={() => step((scale) => scale / ZOOM_STEP)}>
          <ZoomOut className="size-4" aria-hidden />
        </Button>
        <span aria-live="polite" className="min-w-12 text-center text-sm tabular-nums text-fg">
          {Math.round(view.scale * 100)}%
        </span>
        <Button size="sm" aria-label="Phóng to" title="Phóng to" disabled={view.scale >= MAX_ZOOM} onClick={() => step((scale) => scale * ZOOM_STEP)}>
          <ZoomIn className="size-4" aria-hidden />
        </Button>
        <Button size="sm" disabled={!zoomed} onClick={() => setView(FIT_VIEW)}>
          Vừa khung
        </Button>
      </div>
      <div
        ref={box}
        data-testid="zoom-area"
        className={cn('relative flex h-[70vh] w-full touch-none items-center justify-center overflow-hidden rounded-control', zoomed && 'cursor-grab active:cursor-grabbing')}
        onPointerDown={(event) => {
          if (!zoomed) return
          grabbed.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture?.(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (!grabbed.current) return
          const { x, y } = grabbed.current
          grabbed.current = { x: event.clientX, y: event.clientY }
          const { width, height } = area()
          setView((current) => panBy(current, event.clientX - x, event.clientY - y, width, height))
        }}
        onPointerUp={() => {
          grabbed.current = null
        }}
        onPointerCancel={() => {
          grabbed.current = null
        }}
      >
        <div
          data-testid="zoom-picture"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, ...(size ? fitted(size) : {}) }}
          className={cn('relative', size ? CHECKER : 'size-full')}
        >
          <img
            src={url}
            alt={alt}
            draggable={false}
            referrerPolicy="no-referrer"
            className={cn(FIT_IMAGE, 'select-none')}
            onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
              if (naturalWidth && naturalHeight) setLoaded({ url, size: { width: naturalWidth, height: naturalHeight } })
            }}
          />
        </div>
      </div>
    </div>
  )
}

/** The large view of a picture: zoom, the download of the original file, and the actions given; Escape or the backdrop closes it. An action closes it as it runs, so what the action opens is the only layer. */
function LargeView({
  url,
  alt,
  title,
  open,
  onOpenChange,
  download,
  actions,
}: {
  url: string
  alt: string
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
  download: boolean
  actions: ZoomAction[]
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="wide" title={title} className="w-[min(880px,calc(100vw-32px))] mobile:w-full">
        <DialogBody className="items-center">
          <ZoomableImage url={url} alt={alt} />
        </DialogBody>
        <DialogFooter>
          {download ? (
            <Button asChild variant="outline" className="mr-auto">
              <a href={url} download target="_blank" rel="noreferrer">
                <Download className="size-4" aria-hidden />
                Tải
              </a>
            </Button>
          ) : null}
          {actions.map((action) => (
            <Button
              key={action.label}
              variant={action.main ? 'primary' : 'outline'}
              disabled={action.disabled}
              onClick={() => {
                onOpenChange(false)
                action.onClick()
              }}
            >
              {action.label}
            </Button>
          ))}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * A print file at its own shape: the frame takes the ratio of the file as measured, else of the picture once loaded, so
 * the whole design shows; pressing it opens the large view. A very tall file stops at the height of the window and still
 * shows whole.
 */
export function ZoomFrame({ url, alt, title, width, height }: { url: string; alt: string; title: string; width?: number | null; height?: number | null }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState<{ url: string; size: Size } | null>(null)
  const measured = width && height ? { width, height } : null
  const size = measured ?? (loaded?.url === url ? loaded.size : { width: 1, height: 1 })
  return (
    <>
      <button
        type="button"
        aria-label={`Xem lớn: ${alt}`}
        title="Bấm để xem lớn"
        style={fitted(size)}
        onClick={() => setOpen(true)}
        className={cn('relative mx-auto block cursor-zoom-in overflow-hidden rounded-md border border-line p-0 hover:border-line-strong', CHECKER)}
      >
        <img
          src={url}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={FIT_IMAGE}
          onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
            if (naturalWidth && naturalHeight) setLoaded({ url, size: { width: naturalWidth, height: naturalHeight } })
          }}
        />
      </button>
      <LargeView url={url} alt={alt} title={title} open={open} onOpenChange={setOpen} download actions={[]} />
    </>
  )
}

/**
 * A small picture of an item (56 to 72px) that opens large in a wide dialog when pressed, with a download and the
 * actions given for it. Without a picture it shows the icon alone and keeps the words for its tooltip and for a screen
 * reader.
 */
export function ZoomThumb({
  url,
  preview,
  alt,
  title,
  missing,
  download = false,
  actions = [],
  className,
  onOpen,
}: {
  url: string | null
  /** A small copy of the picture for the box; the box falls back to `url` when it does not load. */
  preview?: string
  /** What the picture is, for a screen reader, on the small and on the large picture. */
  alt: string
  /** The title of the large view. */
  title: string
  /** What the box says when there is no picture. */
  missing: string
  download?: boolean
  actions?: ZoomAction[]
  /** The size of the box, 64px unless given. */
  className?: string
  /** Pressing the picture calls this instead of opening the large view here: a viewer that pages through several. */
  onOpen?: () => void
}) {
  const [open, setOpen] = useState(false)
  // The URL whose picture failed to load: the box shows the icon, not the browser's broken image and its alt text.
  const [failed, setFailed] = useState<string | null>(null)
  const [previewFailed, setPreviewFailed] = useState<string | null>(null)
  const src = preview && previewFailed !== preview ? preview : url
  const box = cn('relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-icon border border-line bg-app', className)
  if (!url) {
    return (
      <span title={missing} className={cn(box, 'text-secondary')}>
        <ImageOff className="size-4" aria-hidden />
        <span className="sr-only">{missing}</span>
      </span>
    )
  }
  return (
    <>
      <button
        type="button"
        aria-label={`Xem lớn: ${alt}`}
        title="Bấm để xem lớn"
        onClick={onOpen ?? (() => setOpen(true))}
        className={cn(box, 'cursor-zoom-in hover:border-line-strong')}
      >
        {failed === url ? (
          <ImageOff className="size-4 text-secondary" aria-hidden />
        ) : (
          <img
            src={src ?? url}
            alt={alt}
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={FIT_IMAGE}
            onError={() => (src === url ? setFailed(url) : setPreviewFailed(src))}
          />
        )}
      </button>
      {onOpen ? null : <LargeView url={url} alt={alt} title={title} open={open} onOpenChange={setOpen} download={download} actions={actions} />}
    </>
  )
}
