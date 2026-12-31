// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { useClosingLayer } from './closing-layer'

afterEach(cleanup)

function Layer({ state, giveBack }: { state: 'open' | 'closed' | null; giveBack?: boolean }) {
  const { layerRef, onCloseAutoFocus } = useClosingLayer({ giveBack })
  return (
    <>
      <button type="button">Mở</button>
      {state ? (
        <div ref={layerRef} data-state={state} data-testid="layer" onClick={(event) => onCloseAutoFocus(event.nativeEvent)}>
          <input aria-label="Tìm" />
        </div>
      ) : null}
    </>
  )
}

async function close(giveBack: boolean) {
  const { rerender } = render(<Layer state={null} giveBack={giveBack} />)
  screen.getByRole('button').focus()
  rerender(<Layer state="open" giveBack={giveBack} />)
  screen.getByRole('textbox').focus()
  await act(async () => rerender(<Layer state="closed" giveBack={giveBack} />))
  const layer = screen.getByTestId('layer')
  const leaving = new MouseEvent('click', { bubbles: true, cancelable: true })
  layer.dispatchEvent(leaving)
  return { rerender, layer, called: !leaving.defaultPrevented }
}

it('gives the focus back as the layer starts to close, not once more when it is gone', async () => {
  const { layer, called } = await close(true)
  expect(document.activeElement).toBe(screen.getByText('Mở'))
  expect(layer.inert).toBe(true)
  expect(called).toBe(false)
})

it('takes no key while it closes, and leaves the focus to Radix without `giveBack`', async () => {
  const { rerender, layer, called } = await close(false)
  expect(layer.inert).toBe(true)
  expect(called).toBe(true)
  await act(async () => rerender(<Layer state="open" />))
  expect(layer.inert).toBe(false)
})
