// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TablePager } from './data-table'

afterEach(cleanup)

// jsdom lays nothing out, so this guards the class that kept the text on one line and pushed it out of its card.
describe('TablePager', () => {
  it.each([false, true])('lets its text wrap when the bar is narrow (compact: %s)', (compact) => {
    render(<TablePager label="Công nợ" page={494} total={98765} pageSize={25} onPageChange={() => undefined} compact={compact} />)
    const text = screen.getByText('12.326–12.350 trong 98.765')
    expect(`${text.className} ${screen.getByRole('navigation').className}`).not.toMatch(/nowrap|truncate/)
  })
})
