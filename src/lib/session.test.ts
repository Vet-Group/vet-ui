import { describe, expect, it } from 'vitest'
import { hasCsrfToken, parseSession, readEmbeddedSession } from './session'

const pageWith = (text: string | null) =>
  ({ getElementById: () => (text === null ? null : { textContent: text }) }) as unknown as Document

describe('embedded session', () => {
  it('reads what Frappe rendered into the page', () => {
    const json = JSON.stringify({ user: 'lead@vet.test', full_name: 'Lead', roles: ['VET Operations Lead'] })
    expect(readEmbeddedSession(pageWith(`\n  ${json}\n`))).toEqual({
      user: 'lead@vet.test',
      full_name: 'Lead',
      roles: ['VET Operations Lead'],
    })
  })

  it('finds no session in the raw template (offline shell, dev server)', () => {
    expect(readEmbeddedSession(pageWith('{{ session_json | safe }}'))).toBeNull()
    expect(readEmbeddedSession(pageWith(null))).toBeNull()
    expect(readEmbeddedSession(pageWith(''))).toBeNull()
  })

  it('reads where the realtime server of the site is, and drops what is not a site or a port', () => {
    const base = { user: 'a@b', full_name: 'A', roles: [] }

    expect(parseSession({ ...base, socket: { site: 'vet.localhost', port: '9504' } })?.socket).toEqual({
      site: 'vet.localhost',
      port: '9504',
    })
    expect(parseSession({ ...base, socket: { site: 'erp.example.net' } })?.socket).toEqual({ site: 'erp.example.net' })
    expect(parseSession({ ...base, socket: { site: 'erp.example.net', port: '9000/evil' } })?.socket).toEqual({
      site: 'erp.example.net',
    })
    expect(parseSession({ ...base, socket: { site: '' } })).toEqual(base)
    expect(parseSession({ ...base, socket: 'x' })).toEqual(base)
    expect(parseSession({ ...base, version: '0.5.1', sha: '727dbb6' })).toEqual({ ...base, version: '0.5.1', sha: '727dbb6' })
    expect(parseSession({ ...base, version: 5, sha: '' })).toEqual(base)
    const account = 'https://sso.example.net/realms/vet/account'
    expect(parseSession({ ...base, user_image: '/files/a.png', account_url: account })).toEqual({
      ...base,
      user_image: '/files/a.png',
      account_url: account,
    })
    expect(parseSession({ ...base, user_image: '', account_url: 'javascript:alert(1)' })).toEqual(base)
    expect(parseSession({ ...base, user_image: 5, account_url: 7 })).toEqual(base)
  })

  it('refuses malformed or Guest sessions', () => {
    expect(readEmbeddedSession(pageWith('{oops'))).toBeNull()
    expect(parseSession({ user: 'Guest', full_name: 'Guest', roles: [] })).toBeNull()
    expect(parseSession({ user: 'a@b', full_name: 'A', roles: [1] })).toBeNull()
    expect(parseSession({ user: 'a@b', roles: [] })).toBeNull()
    expect(parseSession(null)).toBeNull()
  })
})

describe('csrf token', () => {
  it('rejects the unrendered placeholder', () => {
    expect(hasCsrfToken('{{ csrf_token }}')).toBe(false)
    expect(hasCsrfToken('')).toBe(false)
    expect(hasCsrfToken(undefined)).toBe(false)
    expect(hasCsrfToken('123564b8cf69c51f751288b5')).toBe(true)
  })
})
