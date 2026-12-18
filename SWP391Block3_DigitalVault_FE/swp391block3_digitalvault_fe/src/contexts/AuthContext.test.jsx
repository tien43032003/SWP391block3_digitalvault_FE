import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { SESSION_EXPIRED_EVENT } from '../api/authRefresh'
import { AuthProvider } from './AuthContext'
import { useAuth } from '../hooks/useAuth'
import { generateKeyPair, getActiveKey, importPrivateKey, setActiveKey } from '../utils/signingKey'
import {
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../utils/tokenStorage'

// Origin của trang giả lập trong jsdom (khai báo ở vite.config.js)
const ORIGIN = 'http://localhost:5000'
const server = setupServer()

const me = { userId: 7, fullName: 'An', email: 'a@b.com', roles: ['Executor'], status: 'Active' }
const tokenDto = {
  userId: 7,
  roles: ['Executor'],
  accessToken: 'new-access',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshToken: 'new-refresh',
}

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider })
}

describe('AuthProvider', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  beforeEach(() => sessionStorage.clear())

  it('mount_NoTokensSaved_FinishesLoadingWithoutUser', async () => {
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.user).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('mount_AccessTokenValid_RestoresUserFromMe', async () => {
    server.use(http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)))
    setAccessToken('valid-access')

    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.user).toEqual(me)
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('mount_AccessTokenRejectedAndNoRefreshToken_ClearsTokensAndHasNoUser', async () => {
    server.use(http.get(`${ORIGIN}/api/auth/me`, () => new HttpResponse(null, { status: 401 })))
    setAccessToken('expired-access')

    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('mount_AccessTokenExpiredButRefreshTokenValid_RefreshesAndRestoresUser', async () => {
    server.use(
      http.get(`${ORIGIN}/api/auth/me`, ({ request }) =>
        request.headers.get('authorization') === 'Bearer new-access'
          ? HttpResponse.json(me)
          : new HttpResponse(null, { status: 401 }),
      ),
      http.post(`${ORIGIN}/api/auth/refresh-token`, () => HttpResponse.json(tokenDto)),
    )
    setAccessToken('expired-access')
    setRefreshToken('old-refresh')

    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.user).toEqual(me)
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('new-refresh')
  })

  it('mount_RefreshTokenRejected_ClearsTokensAndHasNoUser', async () => {
    server.use(
      http.get(`${ORIGIN}/api/auth/me`, () => new HttpResponse(null, { status: 401 })),
      http.post(`${ORIGIN}/api/auth/refresh-token`, () => new HttpResponse(null, { status: 401 })),
    )
    setAccessToken('expired-access')
    setRefreshToken('bad-refresh')

    const { result } = renderAuth()

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('login_ServerReturnsToken_SavesTokensAndSetsUser', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, () => HttpResponse.json(tokenDto)),
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let outcome
    await act(async () => {
      outcome = await result.current.login('a@b.com', 'pass')
    })

    expect(outcome.type).toBe('token')
    expect(outcome.user).toEqual(me)
    expect(result.current.user).toEqual(me)
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('new-refresh')
  })

  it('login_ServerReturnsChallenge_DoesNotSetUserOrTokens', async () => {
    const challenge = { challengeId: 'c'.repeat(32), method: 'Email', requiresTwoFactor: true }
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, () => HttpResponse.json(challenge, { status: 202 })),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let outcome
    await act(async () => {
      outcome = await result.current.login('a@b.com', 'pass')
    })

    expect(outcome).toEqual({ type: 'challenge', data: challenge })
    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('login_WrongPassword_RejectsAndKeepsUserEmpty', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/login`, () => new HttpResponse(null, { status: 401 })))
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await expect(result.current.login('a@b.com', 'wrong')).rejects.toMatchObject({ status: 401 })
    })

    expect(result.current.user).toBeNull()
  })

  it('completeTwoFactor_ValidCode_SavesTokensAndSetsUser', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/2fa/verify`, () => HttpResponse.json(tokenDto)),
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.completeTwoFactor('c'.repeat(32), '123456')
    })

    expect(result.current.user).toEqual(me)
    expect(getAccessToken()).toBe('new-access')
  })

  it('loginWithGoogle_ServerReturnsToken_SavesTokensAndSetsUser', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/google/complete`, () => HttpResponse.json(tokenDto)),
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let outcome
    await act(async () => {
      outcome = await result.current.loginWithGoogle('g'.repeat(32))
    })

    expect(outcome.type).toBe('token')
    expect(result.current.user).toEqual(me)
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('new-refresh')
  })

  it('loginWithGoogle_ServerReturnsChallenge_DoesNotSetUserOrTokens', async () => {
    const challenge = { challengeId: 'c'.repeat(32), method: 'TOTP', requiresTwoFactor: true }
    server.use(
      http.post(`${ORIGIN}/api/auth/google/complete`, () => HttpResponse.json(challenge, { status: 202 })),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let outcome
    await act(async () => {
      outcome = await result.current.loginWithGoogle('g'.repeat(32))
    })

    expect(outcome).toEqual({ type: 'challenge', data: challenge })
    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('verifyGoogleOtp_ServerReturnsToken_SavesTokensAndSetsUser', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/google/otp/verify`, () => HttpResponse.json(tokenDto)),
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
    )
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let outcome
    await act(async () => {
      outcome = await result.current.verifyGoogleOtp('g'.repeat(32), '123456')
    })

    expect(outcome.type).toBe('token')
    expect(result.current.user).toEqual(me)
    expect(getAccessToken()).toBe('new-access')
  })

  it('verifyGoogleOtp_WrongCode_RejectsAndKeepsUserEmpty', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/google/otp/verify`, () => new HttpResponse(null, { status: 400 })))
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await expect(result.current.verifyGoogleOtp('g', '000000')).rejects.toMatchObject({ status: 400 })
    })

    expect(result.current.user).toBeNull()
  })

  it('sessionExpiredEvent_UserLoggedIn_ClearsUserSoAppReturnsToLogin', async () => {
    server.use(http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)))
    setAccessToken('valid-access')
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    })

    expect(result.current.user).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('unmount_AfterSessionStart_StopsListeningToSessionExpiredEvent', async () => {
    const { result, unmount } = renderAuth()
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    unmount()

    // Không còn lắng nghe nên phát sự kiện không gây lỗi cập nhật state sau khi gỡ
    expect(() => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))).not.toThrow()
  })

  it('logout_LoggedInUser_CallsApiAndClearsStateAndTokens', async () => {
    let logoutBody = null
    server.use(
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
      http.post(`${ORIGIN}/api/auth/logout`, async ({ request }) => {
        logoutBody = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    setAccessToken('valid-access')
    setRefreshToken('my-refresh')
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    await act(async () => {
      await result.current.logout()
    })

    expect(logoutBody).toEqual({ refreshToken: 'my-refresh' })
    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('logout_ActiveSigningKey_RemovesItFromMemory', async () => {
    server.use(
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
      http.post(`${ORIGIN}/api/auth/logout`, () => new HttpResponse(null, { status: 204 })),
    )
    setAccessToken('valid-access')
    setRefreshToken('my-refresh')
    setActiveKey(await importPrivateKey((await generateKeyPair()).privateKeyPem))
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    await act(async () => {
      await result.current.logout()
    })

    expect(getActiveKey()).toBeNull()
  })

  it('logout_ApiFails_StillClearsStateAndTokens', async () => {
    server.use(
      http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)),
      http.post(`${ORIGIN}/api/auth/logout`, () => new HttpResponse(null, { status: 500 })),
    )
    setAccessToken('valid-access')
    setRefreshToken('my-refresh')
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    await act(async () => {
      await result.current.logout()
    })

    expect(result.current.user).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('useAuth_OutsideProvider_Throws', () => {
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/)
  })
})
