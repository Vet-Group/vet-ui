// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defaultDensity, readDensity, useDensity, writeDensity } from './density'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('density', () => {
  it('starts comfortable, and compact for the roles that work through long lists', () => {
    expect(defaultDensity(['VET Designer'])).toBe('comfortable')
    expect(defaultDensity(['VET CS'])).toBe('compact')
    expect(defaultDensity(['VET Designer', 'VET Operations'])).toBe('compact')
    expect(defaultDensity([])).toBe('comfortable')
  })

  it('remembers the choice per person, and the choice beats the role default', () => {
    writeDensity('a@vet.test', 'comfortable')

    expect(readDensity('a@vet.test', ['VET CS'])).toBe('comfortable')
    expect(readDensity('b@vet.test', ['VET CS'])).toBe('compact')
  })

  it('ignores a stored value it does not know', () => {
    window.localStorage.setItem('vet.density:a@vet.test', 'huge')

    expect(readDensity('a@vet.test', [])).toBe('comfortable')
  })

  it('stores nothing but the density word', () => {
    writeDensity('a@vet.test', 'compact')

    expect(Object.fromEntries(Object.entries(window.localStorage))).toEqual({ 'vet.density:a@vet.test': 'compact' })
  })

  it('updates every table that uses it at once', () => {
    function Table({ id }: { id: string }) {
      const [density] = useDensity('a@vet.test', [])
      return <span data-testid={id}>{density}</span>
    }
    function Toggle() {
      const [, set] = useDensity('a@vet.test', [])
      return <button onClick={() => set('compact')}>compact</button>
    }
    render(
      <>
        <Table id="one" />
        <Table id="two" />
        <Toggle />
      </>,
    )
    expect(screen.getByTestId('one').textContent).toBe('comfortable')

    act(() => screen.getByRole('button').click())

    expect(screen.getByTestId('one').textContent).toBe('compact')
    expect(screen.getByTestId('two').textContent).toBe('compact')
  })
})
