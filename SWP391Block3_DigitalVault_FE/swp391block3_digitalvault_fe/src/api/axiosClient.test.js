import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { setAccessToken } from '../utils/tokenStorage'

// Origin của trang giả lập trong jsdom (khai báo ở vite.config.js). Request tương đối '/api/...' sẽ gửi tới đây
const ORIGIN = 'http://localhost:5000'
const server = setupServer()

// Nạp lại module sau khi đặt biến môi trường để baseURL được đọc đúng.
// Không truyền baseUrl nghĩa là không đặt biến, dùng giá trị mặc định
async function loadClient(baseUrl) {
  vi.resetModules()
  vi.unstubAllEnvs()
  if (baseUrl !== undefined) vi.stubEnv('VITE_API_BASE_URL', baseUrl)
  const module = await import('./axiosClient')
  return module.default
}

describe('axiosClient', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  beforeEach(() => sessionStorage.clear())

  it('create_NoEnv_DefaultsBaseUrlToApiPrefix', async () => {
    const client = await loadClient()

    expect(client.defaults.baseURL).toBe('/api')
  })

  it('create_EnvHasBaseUrl_UsesIt', async () => {
    const client = await loadClient('/custom-api')

    expect(client.defaults.baseURL).toBe('/custom-api')
  })

  it('request_RelativePath_IsSentUnderApiPrefix', async () => {
    let called = false
    server.use(
      http.get(`${ORIGIN}/api/ping`, () => {
        called = true
        return HttpResponse.json({ success: true })
      }),
    )
    const client = await loadClient()

    await client.get('/ping')

    expect(called).toBe(true)
  })

  it('request_TokenSaved_AttachesBearerHeader', async () => {
    let authHeader = null
    server.use(
      http.get(`${ORIGIN}/api/ping`, ({ request }) => {
        authHeader = request.headers.get('authorization')
        return HttpResponse.json({ success: true })
      }),
    )
    setAccessToken('my-token')
    const client = await loadClient()

    await client.get('/ping')

    expect(authHeader).toBe('Bearer my-token')
  })

  it('request_NoToken_DoesNotAttachAuthorizationHeader', async () => {
    let authHeader = 'unset'
    server.use(
      http.get(`${ORIGIN}/api/ping`, ({ request }) => {
        authHeader = request.headers.get('authorization')
        return HttpResponse.json({ success: true })
      }),
    )
    const client = await loadClient()

    await client.get('/ping')

    expect(authHeader).toBeNull()
  })

  it('request_ServerReturnsApiResponseError_RejectsWithMessageErrorsAndStatus', async () => {
    server.use(
      http.get(`${ORIGIN}/api/ping`, () =>
        HttpResponse.json(
          { success: false, message: 'Dữ liệu không hợp lệ', errors: ['Email bắt buộc'] },
          { status: 400 },
        ),
      ),
    )
    const client = await loadClient()

    await expect(client.get('/ping')).rejects.toMatchObject({
      message: 'Dữ liệu không hợp lệ',
      errors: ['Email bắt buộc'],
      status: 400,
    })
  })

  it('request_ServerReturnsErrorWithoutBody_RejectsWithDefaultMessage', async () => {
    server.use(http.get(`${ORIGIN}/api/ping`, () => new HttpResponse(null, { status: 500 })))
    const client = await loadClient()

    await expect(client.get('/ping')).rejects.toMatchObject({
      message: 'Đã xảy ra lỗi, vui lòng thử lại.',
      errors: [],
      status: 500,
    })
  })

  it('request_BeneficiaryDocumentReturnsExpiredOtpAsBlob_RequestsVerificationAgain', async () => {
    const path = '/beneficiary/handovers/42/documents/2/content'
    const detail = 'Verify beneficiary identity using OTP first.'
    server.use(http.get(`${ORIGIN}/api${path}`, () => HttpResponse.json({ detail }, { status: 403 })))
    const client = await loadClient()
    const onOtpRequired = vi.fn()
    window.addEventListener('lv:beneficiary-otp-required', onOtpRequired)
    try {
      await expect(client.get(path, { responseType: 'blob' })).rejects.toMatchObject({ status: 403, message: detail })
      expect(onOtpRequired).toHaveBeenCalledTimes(1)
    } finally {
      window.removeEventListener('lv:beneficiary-otp-required', onOtpRequired)
    }
  })

  it('request_NetworkFails_RejectsWithConnectionMessage', async () => {
    server.use(http.get(`${ORIGIN}/api/ping`, () => HttpResponse.error()))
    const client = await loadClient()

    await expect(client.get('/ping')).rejects.toMatchObject({
      message: 'Không kết nối được tới máy chủ.',
      status: null,
    })
  })
})
