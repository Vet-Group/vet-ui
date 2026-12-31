// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { setupLook } from './colours'

/** A screen is drawn into the page the way React does it: the shell's main is there, what it holds changes. */
function screen(html: string) {
  document.body.innerHTML = `<main id="main">${html}</main>`
  return document.getElementById('main')!
}

describe('the marks of the page', () => {
  it('say the hue of the title, and follow the title', async () => {
    setupLook({})
    const main = screen('<h1 data-hue="3">Kho</h1><table></table>')
    await vi.waitFor(() => expect(main.getAttribute('data-screen-hue')).toBe('3'))
    main.querySelector('h1')!.setAttribute('data-hue', '5')
    await vi.waitFor(() => expect(main.getAttribute('data-screen-hue')).toBe('5'))
    main.querySelector('h1')!.remove()
    await vi.waitFor(() => expect(main.hasAttribute('data-screen-hue')).toBe(false))
  })

  it('say that the screen has a main action, and that it is a wide board', async () => {
    setupLook({})
    const main = screen('<button data-main="">Lưu</button><div class="vet-board-wide"></div>')
    await vi.waitFor(() => expect(main.hasAttribute('data-has-main')).toBe(true))
    expect(document.documentElement.hasAttribute('data-board-wide')).toBe(true)
    main.replaceChildren()
    await vi.waitFor(() => expect(document.documentElement.hasAttribute('data-board-wide')).toBe(false))
    expect(main.hasAttribute('data-has-main')).toBe(false)
  })
})
