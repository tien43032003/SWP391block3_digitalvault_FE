import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import {
  completeGoogle,
  confirmRegister,
  getGoogleChallenge,
  getMe,
  login,
  logout,
  refreshToken,
  requestPasswordReset,
  requestRegister,
  resend2fa,
  resendGoogleOtp,
  resetPassword,
  verify2fa,
  verifyGoogleOtp,
} from './authApi'
import { googleStartUrl } from './googleStart'

// Origin của trang giả lập trong jsdom (khai báo ở vite.config.js)
const ORIGIN = 'http://localhost:5000'
const server = setupServer()

const tokenDto = {
  userId: 7,
  roles: ['Executor'],
  accessToken: 'access-token',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshToken: 'refresh-token',
}

describe('authApi', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('login_ServerReturns200_ReturnsTokenResult', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/login`, () => HttpResponse.json(tokenDto)))

    const result = await login('a@b.com', 'pass')

    expect(result).toEqual({ type: 'token', data: tokenDto })
  })

  it('login_ServerReturns202_ReturnsChallengeResult', async () => {
    const challenge = { challengeId: 'c'.repeat(32), method: 'Email', requiresTwoFactor: true }
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, () => HttpResponse.json(challenge, { status: 202 })),
    )

    const result = await login('a@b.com', 'pass')

    expect(result).toEqual({ type: 'challenge', data: challenge })
  })

  it('login_AnyCall_SendsEmailAndPasswordInBody', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(tokenDto)
      }),
    )

    await login('a@b.com', 'pass')

    expect(body).toEqual({ email: 'a@b.com', password: 'pass' })
  })

  it('login_ServerReturns401_RejectsWithStatus', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/login`, () =>
        HttpResponse.json({ message: 'Sai thông tin đăng nhập' }, { status: 401 }),
      ),
    )

    await expect(login('a@b.com', 'wrong')).rejects.toMatchObject({ status: 401 })
  })

  it('verify2fa_ValidCode_PostsChallengeAndCodeAndReturnsToken', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/2fa/verify`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(tokenDto)
      }),
    )

    const result = await verify2fa('c'.repeat(32), '123456')

    expect(body).toEqual({ challengeId: 'c'.repeat(32), code: '123456' })
    expect(result).toEqual(tokenDto)
  })

  it('resend2fa_AnyCall_PostsChallengeId', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/2fa/resend`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ challengeId: 'c'.repeat(32) })
      }),
    )

    await resend2fa('c'.repeat(32))

    expect(body).toEqual({ challengeId: 'c'.repeat(32) })
  })

  it('getMe_ServerReturnsProfile_ReturnsData', async () => {
    const me = { userId: 7, fullName: 'An', email: 'a@b.com', roles: ['Executor'], status: 'Active' }
    server.use(http.get(`${ORIGIN}/api/auth/me`, () => HttpResponse.json(me)))

    const result = await getMe()

    expect(result).toEqual(me)
  })

  it('refreshToken_ValidToken_PostsRefreshTokenAndReturnsNewTokens', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/refresh-token`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(tokenDto)
      }),
    )

    const result = await refreshToken('old-refresh')

    expect(body).toEqual({ refreshToken: 'old-refresh' })
    expect(result).toEqual(tokenDto)
  })

  it('logout_WithRefreshToken_PostsRefreshToken', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/logout`, async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await logout('old-refresh')

    expect(body).toEqual({ refreshToken: 'old-refresh' })
  })

  it('requestRegister_AnyCall_PostsFormDataAndReturnsChallenge', async () => {
    const challenge = { challengeId: 'c'.repeat(32), expiresInSeconds: 300, message: 'ok' }
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/register/request`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(challenge)
      }),
    )
    const input = { fullName: 'An', email: 'an@example.com', password: 'MatKhauDai123', confirmPassword: 'MatKhauDai123' }

    const result = await requestRegister(input)

    expect(body).toEqual(input)
    expect(result).toEqual(challenge)
  })

  it('requestRegister_EmailExists409_RejectsWithStatusAndErrorCodeInResponse', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/register/request`, () =>
        HttpResponse.json({ status: 409, detail: 'x', code: 'EMAIL_ALREADY_EXISTS' }, { status: 409 }),
      ),
    )

    await expect(requestRegister({})).rejects.toMatchObject({
      status: 409,
      response: { data: { code: 'EMAIL_ALREADY_EXISTS' } },
    })
  })

  it('confirmRegister_AnyCall_PostsChallengeIdAndCodeAndReturnsAccount', async () => {
    const account = { userId: 9, fullName: 'An', email: 'an@example.com', roles: ['User'] }
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/register/confirm`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(account, { status: 201 })
      }),
    )

    const result = await confirmRegister('c'.repeat(32), '123456')

    expect(body).toEqual({ challengeId: 'c'.repeat(32), code: '123456' })
    expect(result).toEqual(account)
  })

  it('confirmRegister_WrongCode400_RejectsWithStatus', async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/register/confirm`, () =>
        HttpResponse.json({ message: 'Mã OTP không chính xác.' }, { status: 400 }),
      ),
    )

    await expect(confirmRegister('c', '000000')).rejects.toMatchObject({ status: 400 })
  })

  it('requestPasswordReset_AnyCall_PostsEmailAndReturnsResponse', async () => {
    const dto = { expiresInSeconds: 300, message: 'Nếu email tồn tại trong hệ thống, mã OTP đã được gửi.' }
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/forgot-password`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(dto)
      }),
    )

    const result = await requestPasswordReset('an@example.com')

    expect(body).toEqual({ email: 'an@example.com' })
    expect(result).toEqual(dto)
  })

  it('requestPasswordReset_Status429_RejectsWithStatus', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/forgot-password`, () => HttpResponse.json({}, { status: 429 })))

    await expect(requestPasswordReset('an@example.com')).rejects.toMatchObject({ status: 429 })
  })

  it('resetPassword_AnyCall_PostsEmailCodeAndNewPassword', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/auth/reset-password`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ message: 'Đặt lại mật khẩu thành công.' })
      }),
    )

    const result = await resetPassword({
      email: 'an@example.com',
      code: '123456',
      newPassword: 'MatKhauMoiDai1',
      confirmPassword: 'MatKhauMoiDai1',
    })

    expect(body).toEqual({
      email: 'an@example.com',
      code: '123456',
      newPassword: 'MatKhauMoiDai1',
      confirmPassword: 'MatKhauMoiDai1',
    })
    expect(result).toEqual({ message: 'Đặt lại mật khẩu thành công.' })
  })

  it('resetPassword_WrongCode400_RejectsWithStatus', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/reset-password`, () => HttpResponse.json({}, { status: 400 })))

    await expect(resetPassword({})).rejects.toMatchObject({ status: 400 })
  })

  it('getGoogleChallenge_AnyCall_ReturnsStateFromServer', async () => {
    const state = { challengeId: 'g'.repeat(32), expiresAt: '2026-12-02T10:05:00Z', requiresOtp: false }
    server.use(http.get(`${ORIGIN}/api/auth/google/challenge`, () => HttpResponse.json(state)))

    expect(await getGoogleChallenge()).toEqual(state)
  })

  it('completeGoogle_ServerReturns200_ReturnsTokenResult', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/google/complete`, () => HttpResponse.json(tokenDto)))

    expect(await completeGoogle('g'.repeat(32))).toEqual({ type: 'token', data: tokenDto })
  })

  it('completeGoogle_ServerReturns202_ReturnsChallengeResult', async () => {
    const challenge = { challengeId: 'c'.repeat(32), method: 'TOTP', requiresTwoFactor: true }
    server.use(
      http.post(`${ORIGIN}/api/auth/google/complete`, () => HttpResponse.json(challenge, { status: 202 })),
    )

    expect(await completeGoogle('g'.repeat(32))).toEqual({ type: 'challenge', data: challenge })
  })

  it('completeGoogle_AnyCall_SendsChallengeIdAndVaultRequestHeader', async () => {
    let body = null
    let header = null
    server.use(
      http.post(`${ORIGIN}/api/auth/google/complete`, async ({ request }) => {
        body = await request.json()
        header = request.headers.get('x-vault-request')
        return HttpResponse.json(tokenDto)
      }),
    )

    await completeGoogle('g'.repeat(32))

    expect(body).toEqual({ challengeId: 'g'.repeat(32) })
    // BE bắt buộc header này cho các lệnh ghi dùng cookie của Google
    expect(header).toBe('1')
  })

  it('verifyGoogleOtp_ServerReturns200_ReturnsTokenResultAndSendsHeader', async () => {
    let body = null
    let header = null
    server.use(
      http.post(`${ORIGIN}/api/auth/google/otp/verify`, async ({ request }) => {
        body = await request.json()
        header = request.headers.get('x-vault-request')
        return HttpResponse.json(tokenDto)
      }),
    )

    const result = await verifyGoogleOtp('g'.repeat(32), '123456')

    expect(result).toEqual({ type: 'token', data: tokenDto })
    expect(body).toEqual({ challengeId: 'g'.repeat(32), code: '123456' })
    expect(header).toBe('1')
  })

  it('verifyGoogleOtp_ServerReturns202_ReturnsChallengeResult', async () => {
    const challenge = { challengeId: 'c'.repeat(32), method: 'Email', requiresTwoFactor: true }
    server.use(
      http.post(`${ORIGIN}/api/auth/google/otp/verify`, () => HttpResponse.json(challenge, { status: 202 })),
    )

    expect(await verifyGoogleOtp('g', '123456')).toEqual({ type: 'challenge', data: challenge })
  })

  it('verifyGoogleOtp_WrongCode400_RejectsWithStatus', async () => {
    server.use(http.post(`${ORIGIN}/api/auth/google/otp/verify`, () => HttpResponse.json({}, { status: 400 })))

    await expect(verifyGoogleOtp('g', '000000')).rejects.toMatchObject({ status: 400 })
  })

  it('resendGoogleOtp_AnyCall_PostsChallengeIdWithHeaderAndReturnsNewChallenge', async () => {
    const next = { challengeId: 'h'.repeat(32), expiresAt: '2026-12-02T10:10:00Z' }
    let body = null
    let header = null
    server.use(
      http.post(`${ORIGIN}/api/auth/google/otp/resend`, async ({ request }) => {
        body = await request.json()
        header = request.headers.get('x-vault-request')
        return HttpResponse.json(next)
      }),
    )

    const result = await resendGoogleOtp('g'.repeat(32))

    expect(result).toEqual(next)
    expect(body).toEqual({ challengeId: 'g'.repeat(32) })
    expect(header).toBe('1')
  })
})

describe('googleStartUrl', () => {
  it('googleStartUrl_Always_PointsToBackendStartWithCurrentOrigin', () => {
    const url = googleStartUrl()

    expect(url).toBe(`/api/auth/google/start?origin=${encodeURIComponent(window.location.origin)}`)
  })
})
