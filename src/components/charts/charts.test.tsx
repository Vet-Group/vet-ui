// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColumnChart } from './column-chart'
import { RankedBars } from './ranked-bars'
import { percentOf, share } from './series'
import { ChartLegend, StackedBar } from './stacked-bar'

afterEach(cleanup)

describe('share', () => {
  it('is the part of the largest, at least the floor above zero, and nothing for zero', () => {
    expect(share(50, 100)).toBe('50%')
    expect(share(1, 1000, 3)).toBe('3%')
    expect(share(0, 100, 3)).toBe('0%')
    expect(share(5, 0)).toBe('0%')
  })
})

describe('percentOf', () => {
  it('is a whole percentage, "<1%" for a part that rounds to nothing, and empty without a total', () => {
    expect(percentOf(1, 4)).toBe('25%')
    expect(percentOf(2, 3)).toBe('67%')
    expect(percentOf(1, 1000)).toBe('<1%')
    expect(percentOf(0, 10)).toBe('0%')
    expect(percentOf(3, 0)).toBe('')
  })
})

describe('RankedBars', () => {
  it('ranks the rows with a bar against the largest and fills the places left blank', () => {
    render(
      <RankedBars
        label="Top"
        places={4}
        unit="cái"
        rows={[
          { key: 'A', label: 'A', value: 10 },
          { key: 'B', label: 'B', value: 5 },
        ]}
      />,
    )
    const list = screen.getByRole('list', { name: 'Top' })
    expect(list.children).toHaveLength(4)
    const [first, second] = within(list).getAllByRole('listitem')
    expect(first?.getAttribute('title')).toBe('A: 10 cái')
    expect((first?.querySelector('.bg-series-1') as HTMLElement).style.width).toBe('100%')
    expect((second?.querySelector('.bg-series-1') as HTMLElement).style.width).toBe('50%')
  })

  it('writes each value with the given format', () => {
    render(<RankedBars label="Top" places={1} unit="trả lại" format={(value) => `${value}%`} rows={[{ key: 'A', label: 'A', value: 50 }]} />)
    const [item] = within(screen.getByRole('list', { name: 'Top' })).getAllByRole('listitem')
    expect(item?.getAttribute('title')).toBe('A: 50% trả lại')
    expect(item?.textContent).toContain('50%')
  })
})

describe('StackedBar', () => {
  it('is an image named by its parts, drawing only the parts above zero, each with its title', () => {
    render(
      <StackedBar
        label="Kho: 2 chờ, 0 đang, 8 xong"
        unit="đơn"
        segments={[
          { key: 'a', label: 'Chờ', value: 2, series: 2 },
          { key: 'b', label: 'Đang', value: 0, series: 1 },
          { key: 'c', label: 'Xong', value: 8, series: 3 },
        ]}
      />,
    )
    const bar = screen.getByRole('img', { name: 'Kho: 2 chờ, 0 đang, 8 xong' })
    expect(Array.from(bar.children).map((part) => part.getAttribute('title'))).toEqual(['Chờ: 2 đơn', 'Xong: 8 đơn'])
  })

  it('has a legend whose text keeps the text colour', () => {
    render(<ChartLegend items={[{ label: 'Chờ', series: 2 }]} />)
    const item = screen.getByText('Chờ')
    expect(item.className).not.toMatch(/series/)
    expect(item.querySelector('.bg-series-2')).toBeTruthy()
  })
})

describe('ColumnChart', () => {
  it('draws one column per value with its label and puts the same numbers in a table', () => {
    render(
      <ColumnChart
        label="Theo ngày"
        valueHeader="Số cái"
        columns={[
          { key: '1', label: '01/11', value: 4, text: '4' },
          { key: '2', label: '02/11', value: 2, text: '2', sub: '9 cái' },
        ]}
      />,
    )
    expect(screen.getByRole('img', { name: 'Theo ngày' })).toBeTruthy()
    expect(screen.getByTitle('02/11 (9 cái): 2')).toBeTruthy()
    const table = screen.getByRole('table', { name: 'Theo ngày' })
    expect(within(table).getAllByRole('row').map((row) => row.textContent)).toEqual(['01/11Số cái: 4', '02/11 (9 cái)Số cái: 2'])
  })

  const days = Array.from({ length: 30 }, (_, index) => ({ key: `${index}`, label: `${index + 1}/11`, axis: `${index + 1}`, value: index, text: `${index}` }))

  it('keeps its wide columns and writes the label under each when not dense, whatever the axis says', () => {
    const { container } = render(<ColumnChart label="Theo ngày" valueHeader="Số cái" columns={days.slice(0, 2)} />)

    expect(container.querySelectorAll('.min-w-\\[2\\.125rem\\]')).toHaveLength(4)
    expect(screen.getByText('1/11', { selector: '.text-secondary' })).toBeTruthy()
    expect(screen.queryByText('1', { selector: '.text-secondary' })).toBeNull()
  })

  it('draws narrow columns with their axis when dense, the label still in each title and in the table', () => {
    const { container } = render(<ColumnChart label="Theo ngày" valueHeader="Số cái" columns={days} dense />)

    expect(container.querySelectorAll('.min-w-\\[1\\.125rem\\]')).toHaveLength(60)
    expect(container.querySelector('.min-w-\\[2\\.125rem\\]')).toBeNull()
    expect(screen.getByText('30', { selector: '.text-secondary' })).toBeTruthy()
    expect(screen.getByTitle('30/11: 29')).toBeTruthy()
    expect(within(screen.getByRole('table', { name: 'Theo ngày' })).getAllByRole('row')[29]?.textContent).toBe('30/11Số cái: 29')
  })

  it('brings its columns closer when they do not fit, writes the largest and the last value and a label every few', () => {
    const room = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(324)
    const { container } = render(<ColumnChart label="Dày" valueHeader="Số cái" columns={days.map((day) => (day.key === '9' ? { ...day, value: 99, text: '99' } : day))} dense />)
    expect(container.querySelector('.min-w-\\[1\\.125rem\\]')).toBeNull()
    expect([...container.querySelectorAll('.text-fg')].map((one) => one.textContent)).toEqual(['99', '29'])
    expect(screen.getByText('30', { selector: '.text-secondary > span' })).toBeTruthy()
    expect(screen.queryByText('29', { selector: '.text-secondary > span' })).toBeNull()
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(30)
    room.mockRestore()
  })
})

describe('ColumnChart with a mark', () => {
  it('draws the line at its value, taller than the columns when it is, and names it under the chart', () => {
    const { container } = render(
      <ColumnChart label="Mỗi ngày" valueHeader="Số cái" mark={{ value: 20, label: 'Trung bình kỳ trước: 20' }} columns={[{ key: 'a', label: 'a', value: 10, text: '10' }]} />,
    )
    expect((container.querySelector('[data-mark]') as HTMLElement).style.bottom).toBe('calc(80%)')
    expect((container.querySelector('.bg-series-1') as HTMLElement).style.height).toBe('calc(40%)')
    expect(screen.getByText('Trung bình kỳ trước: 20')).toBeTruthy()
  })
})
