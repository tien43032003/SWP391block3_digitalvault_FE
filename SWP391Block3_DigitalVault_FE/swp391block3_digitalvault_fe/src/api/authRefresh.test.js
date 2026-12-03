import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import axiosClient from './axiosClient'
import { SESSION_EXPIRED_EVENT, setupAuthRefresh } from './authRefresh'
import { getAccessToken, getRefreshToken, setAccessToken, setRefreshToken } from '../utils/tokenStorage'

// Origin của trang giả lập trong jsdom (khai báo ở vite.config.js)
const ORIGIN = 'http://localhost:5000'
const server = setupServer()

const newTokens = { accessToken: 'new-access', refreshToken: 'new-refresh', tokenType: 'Bearer', expiresIn: 900 }

// Endpoint cần đăng nhập: chỉ chấp nhận access token mới, token cũ trả 401
function protectedVaults(counter) {
  return http.get(`${ORIGIN}/api/owner/vaults`, ({ request }) => {
    if (counter) counter.calls += 1
    return request.headers.get('authorization') === 'Bearer new-access'
      ? HttpResponse.json({ items: [] })
      : new HttpResponse(null, { status: 401 })
  })
}

function refreshEndpoint(counter, response = () => HttpResponse.json(newTokens)) {
  return http.post(`${ORIGIN}/api/auth/refresh-token`, () => {
    counter.calls += 1
    return response()
  })
}

describe('setupAuthRefresh', () => {
  beforeAll(() => {
    server.listen({ onUnhandledRequest: 'error' })
    setupAuthRefresh()
  })
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  beforeEach(() => {
    sessionStorage.clear()
    setAccessToken('old-access')
    setRefreshToken('old-refresh')
  })

  it('request_AccessTokenExpired_RefreshesTokensAndRetriesOnce', async () => {
    const refresh = { calls: 0 }
    server.use(protectedVaults(), refreshEndpoint(refresh))

    const response = await axiosClient.get('/owner/vaults')

    expect(response.status).toBe(200)
    expect(refresh.calls).toBe(1)
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('new-refresh')
  })

  it('request_SeveralExpiredAtOnce_RefreshesOnlyOnce', async () => {
    const refresh = { calls: 0 }
    server.use(protectedVaults(), refreshEndpoint(refresh))

    const responses = await Promise.all([
      axiosClient.get('/owner/vaults'),
      axiosClient.get('/owner/vaults'),
      axiosClient.get('/owner/vaults'),
    ])

    expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
    expect(refresh.calls).toBe(1)
  })

  it('request_RefreshResponseWithoutRefreshToken_KeepsTheOldRefreshToken', async () => {
    server.use(
      protectedVaults(),
      refreshEndpoint({ calls: 0 }, () => HttpResponse.json({ accessToken: 'new-access' })),
    )

    await axiosClient.get('/owner/vaults')

    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('old-refresh')
  })

  it('request_RefreshRejected_ClearsTokensNotifiesAppAndRejectsOriginalError', async () => {
    const refresh = { calls: 0 }
    const expired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, expired)
    server.use(protectedVaults(), refreshEndpoint(refresh, () => new HttpResponse(null, { status: 401 })))

    await expect(axiosClient.get('/owner/vaults')).rejects.toMatchObject({ status: 401 })

    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(expired).toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, expired)
  })

  it('request_ExpiredWithoutRefreshToken_ClearsTokensWithoutCallingRefresh', async () => {
    const refresh = { calls: 0 }
    const expired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, expired)
    sessionStorage.removeItem('dv_refresh_token')
    server.use(protectedVaults(), refreshEndpoint(refresh))

    await expect(axiosClient.get('/owner/vaults')).rejects.toMatchObject({ status: 401 })

    expect(refresh.calls).toBe(0)
    expect(getAccessToken()).toBeNull()
    expect(expired).toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, expired)
  })

  it('request_AnonymousUnauthorized_DoesNotTryToRefreshOrNotify', async () => {
    const refresh = { calls: 0 }
    const expired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, expired)
    sessionStorage.clear()
    server.use(protectedVaults(), refreshEndpoint(refresh))

    await expect(axiosClient.get('/owner/vaults')).rejects.toMatchObject({ status: 401 })

    expect(refresh.calls).toBe(0)
    expect(expired).not.toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, expired)
  })

  it('request_StillUnauthorizedAfterRefresh_RejectsInsteadOfLooping', async () => {
    const refresh = { calls: 0 }
    const vaults = { calls: 0 }
    server.use(
      http.get(`${ORIGIN}/api/owner/vaults`, () => {
        vaults.calls += 1
        return new HttpResponse(null, { status: 401 })
      }),
      refreshEndpoint(refresh),
    )

    await expect(axiosClient.get('/owner/vaults')).rejects.toMatchObject({ status: 401 })

    expect(refresh.calls).toBe(1)
    expect(vaults.calls).toBe(2)
  })

  it('request_LoginReturns401_IsNotRefreshed', async () => {
    const refresh = { calls: 0 }
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, () => new HttpResponse(null, { status: 401 })),
      refreshEndpoint(refresh),
    )

    await expect(axiosClient.post('/auth/login', { email: 'a@b.com', password: 'x' })).rejects.toMatchObject({
      status: 401,
    })

    expect(refresh.calls).toBe(0)
    expect(getAccessToken()).toBe('old-access')
  })

  it('request_ServerError500_IsNotRefreshed', async () => {
    const refresh = { calls: 0 }
    server.use(
      http.get(`${ORIGIN}/api/owner/vaults`, () => new HttpResponse(null, { status: 500 })),
      refreshEndpoint(refresh),
    )

    await expect(axiosClient.get('/owner/vaults')).rejects.toMatchObject({ status: 500 })

    expect(refresh.calls).toBe(0)
  })

  it('setupAuthRefresh_CalledTwice_InstallsInterceptorOnlyOnce', async () => {
    const refresh = { calls: 0 }
    setupAuthRefresh()
    server.use(protectedVaults(), refreshEndpoint(refresh))

    await axiosClient.get('/owner/vaults')

    expect(refresh.calls).toBe(1)
  })
})
