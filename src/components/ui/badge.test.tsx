// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Badge } from './badge'

beforeEach(() => void (document.documentElement.dataset.look = 'glass'))
afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.look
})

it('draws a state as a filled tag of its tone and a reason as words after a dot of its tone', () => {
  render(
    <>
      <Badge tone="warn">Chờ</Badge>
      <Badge tone="info" dot>
        Sai địa chỉ
      </Badge>
    </>,
  )
  const state = screen.getByText('Chờ')
  const reason = screen.getByText('Sai địa chỉ')
  expect([state.dataset.tag, state.hasAttribute('data-dot')]).toEqual(['warn', false])
  expect([reason.dataset.tag, reason.hasAttribute('data-dot'), reason.dataset.step]).toEqual(['info', true, undefined])
})
