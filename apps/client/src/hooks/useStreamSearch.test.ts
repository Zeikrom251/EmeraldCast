import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useStreamSearch } from './useStreamSearch'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('reports a refused search, drops the old results and recovers on the next query', async () => {
  vi.useFakeTimers()
  const ok = { data: { searchUsers: { edges: [{ node: { login: 'kai', stream: null } }] } } }
  const refused = { errors: [{ message: 'failed integrity check' }], data: { searchUsers: null } }
  const replies = [ok, refused, ok]
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(replies.shift())))
  )
  const settle = () => act(() => vi.advanceTimersByTimeAsync(400))

  const { result, rerender } = renderHook(({ q }) => useStreamSearch(q), {
    initialProps: { q: 'k' },
  })
  await settle()
  expect(result.current).toMatchObject({ results: [{ login: 'kai' }], failed: false })

  rerender({ q: 'ka' })
  await settle()
  expect(result.current).toEqual({ results: [], loading: false, failed: true })

  rerender({ q: 'kai' })
  await settle()
  expect(result.current).toMatchObject({ results: [{ login: 'kai' }], failed: false })
})
