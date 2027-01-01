// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { tabIds, Tabs } from './tabs'

afterEach(cleanup)

const TABS = [
  { key: 'one', label: 'Một' },
  { key: 'two', label: 'Hai' },
  { key: 'three', label: 'Ba' },
] as const

function Bar() {
  const [tab, setTab] = useState<'one' | 'two' | 'three'>('two')
  return (
    <>
      <Tabs id="mau" label="Phần mẫu" tabs={TABS} value={tab} onChange={setTab} />
      <div role="tabpanel" id={tabIds('mau', tab).panel} aria-labelledby={tabIds('mau', tab).tab} />
    </>
  )
}

it('is one stop of the Tab key, and the arrows, Home and End show the tab they reach', async () => {
  render(<Bar />)
  const at = () => [document.activeElement?.textContent, screen.getByRole('tab', { selected: true }).textContent]
  await userEvent.tab()
  expect(at()).toEqual(['Hai', 'Hai'])
  for (const [key, name] of [['ArrowRight', 'Ba'], ['ArrowRight', 'Một'], ['ArrowLeft', 'Ba'], ['Home', 'Một'], ['End', 'Ba']]) {
    await userEvent.keyboard(`{${key}}`)
    expect(at()).toEqual([name, name])
  }
  await userEvent.tab()
  expect(document.activeElement).toBe(document.body)
  await userEvent.click(screen.getByRole('tab', { name: 'Một' }))
  expect(screen.getByRole('tabpanel', { name: 'Một' }).id).toBe(screen.getByRole('tab', { name: 'Một' }).getAttribute('aria-controls'))
})

it('with `loads` passes the tabs without showing them, until Enter, Space or a click', async () => {
  const show = vi.fn()
  render(<Tabs label="Phần mẫu" tabs={TABS} value="one" onChange={show} loads />)
  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  expect(document.activeElement?.textContent).toBe('Ba')
  expect(show).not.toHaveBeenCalled()
  await userEvent.keyboard('{Enter}')
  await userEvent.keyboard('{ArrowLeft} ')
  expect(show.mock.calls).toEqual([['three'], ['two']])
})
