import { Download, ImageOff } from 'lucide-react'
import { ZoomFrame, ZoomThumb, type ZoomAction } from './image-zoom'
import { fileLabel } from '../lib/file-label'
import { FIT_IMAGE } from '../lib/image-view'

/** A picture of a file with its name and a download link; small, it opens large when pressed. */
export function Thumb({
  label,
  url,
  preview,
  missing,
  small = false,
  actions,
  zoom,
  onOpen,
}: {
  label: string
  url: string | null
  /** A small thumbnail shows this preview when it loads, else `url`. */
  preview?: string
  missing: string
  /** A 64px thumbnail that opens large when pressed, with the download and `actions` in the large view. */
  small?: boolean
  actions?: ZoomAction[]
  /** The frame takes the shape of the file (its measures, else the picture's) and opens the large view with zoom. */
  zoom?: { title: string; width?: number | null; height?: number | null }
  /** A small thumbnail calls this when pressed instead of opening its own large view. */
  onOpen?: () => void
}) {
  if (small) {
    return (
      <figure className="m-0 flex w-16 flex-none flex-col gap-1">
        <ZoomThumb url={url} preview={preview} alt={label} title={label} missing={missing} download actions={actions} onOpen={onOpen} />
        <figcaption className="flex items-center justify-between gap-1 text-[11px] text-muted">
          <span className="truncate" title={fileLabel(label).full}>
            {fileLabel(label).short}
          </span>
          {url ? (
            <a href={url} download target="_blank" rel="noreferrer" className="-m-1.5 inline-grid shrink-0 place-items-center p-1.5 text-fg-2" aria-label={`Tải ${label}`} title={`Tải ${label}`}>
              <Download className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </figcaption>
      </figure>
    )
  }
  return (
    <figure className="m-0 flex min-w-0 flex-1 flex-col gap-1">
      {url && zoom ? (
        <ZoomFrame url={url} alt={label} title={zoom.title} width={zoom.width} height={zoom.height} />
      ) : (
        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[8px] border border-line bg-app">
          {url ? (
            <img src={url} alt={label} loading="lazy" referrerPolicy="no-referrer" className={FIT_IMAGE} />
          ) : (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-[11.5px] text-muted">
              <ImageOff className="size-4" aria-hidden />
              {missing}
            </span>
          )}
        </div>
      )}
      <figcaption className="flex items-center justify-between gap-1 text-[11.5px] text-muted">
        <span className="truncate" title={fileLabel(label).full}>
          {fileLabel(label).short}
        </span>
        {url ? (
          <a href={url} download target="_blank" rel="noreferrer" className="-my-1.5 inline-flex items-center gap-0.5 py-1.5 text-fg-2" aria-label={`Tải ${label}`}>
            <Download className="size-3.5" aria-hidden />
            Tải
          </a>
        ) : null}
      </figcaption>
    </figure>
  )
}
