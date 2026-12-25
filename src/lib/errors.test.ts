import { describe, expect, it } from 'vitest'
import { serverMessages, toUiError } from './errors'

const packed = (...messages: string[]) => JSON.stringify(messages.map((message) => JSON.stringify({ message })))

describe('serverMessages', () => {
  it('unpacks the double-encoded list and strips markup', () => {
    expect(serverMessages(packed('Nothing was decided.<br>2 of 3 lines <b>refused</b>'))).toEqual([
      'Nothing was decided. 2 of 3 lines refused',
    ])
  })

  it('returns nothing for missing or broken input instead of throwing', () => {
    expect(serverMessages(undefined)).toEqual([])
    expect(serverMessages('not json')).toEqual([])
    expect(serverMessages('{"a":1}')).toEqual([])
  })
})

describe('toUiError', () => {
  it('treats status 0 as offline: the request never reached the server', () => {
    expect(toUiError({ httpStatus: 0, message: 'Network Error' }, true)).toMatchObject({ kind: 'offline', status: 0 })
  })

  it('treats any failure while the browser is offline as offline', () => {
    expect(toUiError({ httpStatus: 500 }, false).kind).toBe('offline')
  })

  it('separates an ended session from a missing permission', () => {
    expect(toUiError({ httpStatus: 401 }, true).kind).toBe('session')
    const refused = toUiError({ httpStatus: 403, _server_messages: packed('Separation of Duties: no') }, true)
    expect(refused).toMatchObject({ kind: 'permission', status: 403, detail: 'Separation of Duties: no' })
  })

  it('reads a 403 flagged session_expired as an ended session', () => {
    expect(toUiError({ httpStatus: 403, session_expired: 1 }, true)).toMatchObject({
      kind: 'session',
      title: 'Phiên đăng nhập đã hết hạn',
    })
  })

  it('reads a 403 telling a Guest to log in as an ended session', () => {
    const guest = packed('You are not permitted to access this resource. Login to access', 'Function x is not whitelisted.')
    expect(toUiError({ httpStatus: 403, _server_messages: guest }, true).kind).toBe('session')
  })

  it('keeps the status and the server text for other failures', () => {
    expect(toUiError({ httpStatus: 417, _server_messages: packed('Choose at least one order line') }, true)).toMatchObject({
      kind: 'server',
      status: 417,
      title: 'Chưa thực hiện được',
      detail: 'Choose at least one order line',
    })
  })

  it('calls a failure of the server a server error', () => {
    expect(toUiError({ httpStatus: 500, _server_messages: packed('Boom') }, true).title).toBe('Máy chủ báo lỗi')
    expect(toUiError({ httpStatus: 417 }, true).title).toBe('Máy chủ báo lỗi')
  })

  it('copes with something that is not an error object', () => {
    expect(toUiError(undefined, true).kind).toBe('offline')
    expect(toUiError('boom', true).kind).toBe('offline')
  })
})
