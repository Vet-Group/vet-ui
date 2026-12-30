import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { HeadRow } from './head-row'

const html = (node: React.ReactElement) => renderToStaticMarkup(<table>{node}</table>)

it('writes the head a screen would write by hand', () => {
  const hand = (
    <thead className="sticky">
      <tr className="text-muted">
        <th scope="col" className="px-2">Đơn</th>
        <th scope="col" className="px-2 text-right">Tiền</th>
        <th scope="col" className="px-2" />
      </tr>
    </thead>
  )
  expect(html(<HeadRow className="sticky" row="text-muted" cell="px-2" of={['Đơn', ['Tiền', 'px-2 text-right'], '']} />)).toBe(html(hand))
})

it('leaves out a column that is null or false, and keeps one whose words are', () => {
  expect(html(<HeadRow of={['A', null, false, [null], [false, 'b']]} />)).toBe(
    '<table><thead><tr><th scope="col">A</th><th scope="col"></th><th scope="col" class="b"></th></tr></thead></table>',
  )
})
