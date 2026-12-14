import { beforeEach, expect, test, vi } from 'vitest'
import { api, forgetCsrfToken } from './client'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => forgetCsrfToken())

test('a write carries the CSRF token, and one token is reused', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({ token: 'abc' }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
  await api.put('/api/a', { x: 1 })
  await api.delete('/api/b')
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/auth/csrf', '/api/a', '/api/b'])
  expect(fetch.mock.calls[1]?.[1]?.headers).toMatchObject({ 'X-CSRF-TOKEN': 'abc' })
})

test('a stale token is replaced once', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({ token: 'old' }))
    .mockResolvedValueOnce(json({ code: 'csrf' }, 400))
    .mockResolvedValueOnce(json({ token: 'new' }))
    .mockResolvedValueOnce(json({ ok: true }))
  await expect(api.post('/api/a')).resolves.toEqual({ ok: true })
  expect(fetch.mock.calls[3]?.[1]?.headers).toMatchObject({ 'X-CSRF-TOKEN': 'new' })
})

test('errors carry the message written for the user', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({ detail: 'Không tìm thấy đơn này.' }, 404))
    .mockResolvedValueOnce(new Response('<html>', { status: 502 }))
    .mockRejectedValueOnce(new TypeError('network'))
  await expect(api.get('/a')).rejects.toMatchObject({ status: 404, message: 'Không tìm thấy đơn này.' })
  await expect(api.get('/a')).rejects.toMatchObject({ status: 502, message: 'Có lỗi ngoài dự kiến. Thử lại sau.' })
  await expect(api.get('/a')).rejects.toMatchObject({ status: 0 })
})
