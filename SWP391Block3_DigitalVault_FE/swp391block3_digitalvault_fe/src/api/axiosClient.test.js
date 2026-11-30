import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { setAccessToken } from '../utils/tokenStorage'

const API_URL = 'http://localhost:5000'
const server = setupServer()

// Nạp lại module sau khi đặt biến môi trường để baseURL được đọc đúng
async function loadClient() {
  vi.resetModules()
  vi.stubEnv('VITE_API_URL', API_URL)
  const module = await import('./axiosClient')
  return module.default
}

describe('axiosClient', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  beforeEach(() => localStorage.clear())

  it('request_EnvHasApiUrl_UsesItAsBaseUrl', async () => {
    const client = await loadClient()

    expect(client.defaults.baseURL).toBe(API_URL)
  })

  it('request_TokenSaved_AttachesBearerHeader', async () => {
    let authHeader = null
    server.use(
      http.get(`${API_URL}/api/ping`, ({ request }) => {
        authHeader = request.headers.get('authorization')
        return HttpResponse.json({ success: true })
      }),
    )
    setAccessToken('my-token')
    const client = await loadClient()

    await client.get('/api/ping')

    expect(authHeader).toBe('Bearer my-token')
  })

  it('request_NoToken_DoesNotAttachAuthorizationHeader', async () => {
    let authHeader = 'unset'
    server.use(
      http.get(`${API_URL}/api/ping`, ({ request }) => {
        authHeader = request.headers.get('authorization')
        return HttpResponse.json({ success: true })
      }),
    )
    const client = await loadClient()

    await client.get('/api/ping')

    expect(authHeader).toBeNull()
  })

  it('request_ServerReturnsApiResponseError_RejectsWithMessageErrorsAndStatus', async () => {
    server.use(
      http.get(`${API_URL}/api/ping`, () =>
        HttpResponse.json(
          { success: false, message: 'Dữ liệu không hợp lệ', errors: ['Email bắt buộc'] },
          { status: 400 },
        ),
      ),
    )
    const client = await loadClient()

    await expect(client.get('/api/ping')).rejects.toMatchObject({
      message: 'Dữ liệu không hợp lệ',
      errors: ['Email bắt buộc'],
      status: 400,
    })
  })

  it('request_ServerReturnsErrorWithoutBody_RejectsWithDefaultMessage', async () => {
    server.use(http.get(`${API_URL}/api/ping`, () => new HttpResponse(null, { status: 500 })))
    const client = await loadClient()

    await expect(client.get('/api/ping')).rejects.toMatchObject({
      message: 'Đã xảy ra lỗi, vui lòng thử lại.',
      errors: [],
      status: 500,
    })
  })

  it('request_NetworkFails_RejectsWithConnectionMessage', async () => {
    server.use(http.get(`${API_URL}/api/ping`, () => HttpResponse.error()))
    const client = await loadClient()

    await expect(client.get('/api/ping')).rejects.toMatchObject({
      message: 'Không kết nối được tới máy chủ.',
      status: null,
    })
  })
})
