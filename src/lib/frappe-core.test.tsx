// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useMutation, useQuery } from './frappe-core'

const call = vi.fn()
const answer = { data: undefined, error: undefined as unknown, isLoading: false, mutate: vi.fn() }
vi.mock('frappe-react-sdk', () => ({ useFrappePostCall: () => ({ call, loading: false }), useFrappeGetCall: () => answer }))

afterEach(() => {
  vi.restoreAllMocks()
  call.mockReset()
})

const write = () => renderHook(() => useMutation('app.save')).result.current.run({})

it('tells a write refused offline, which never left, from one that got no answer', async () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  await expect(write()).rejects.toEqual({ kind: 'offline', status: 0, title: 'Không có kết nối tới máy chủ', detail: null, sent: false })
  expect(call).not.toHaveBeenCalled()
  online.mockReturnValue(true)
  call.mockRejectedValue({ httpStatus: 0 })
  await expect(write()).rejects.toMatchObject({ kind: 'offline', sent: true })
  call.mockRejectedValue({ httpStatus: 504 })
  await expect(write()).rejects.toMatchObject({ kind: 'server', status: 504, sent: true })
})

it('says nothing of sending on a read that failed', () => {
  answer.error = { httpStatus: 502 }
  const { error } = renderHook(() => useQuery('app.list', undefined)).result.current
  expect(error).toMatchObject({ kind: 'server', status: 502 })
  expect(error).not.toHaveProperty('sent')
})
