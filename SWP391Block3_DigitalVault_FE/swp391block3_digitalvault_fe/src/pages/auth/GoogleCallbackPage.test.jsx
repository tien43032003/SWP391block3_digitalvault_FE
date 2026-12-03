import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import GoogleCallbackPage from './GoogleCallbackPage'

vi.mock('../../api/authApi')

const GOOGLE_ID = 'g'.repeat(32)
const apiError = (status) => Object.assign(new Error('x'), { status })

function OtpStub() {
  const { state } = useLocation()
  return <p>Trang OTP Google {state?.challenge?.challengeId?.slice(0, 3)}</p>
}

function TwoFactorStub() {
  const { state } = useLocation()
  return <p>Trang 2FA {state?.challenge?.challengeId?.slice(0, 3)}</p>
}

function renderPage({ auth = {}, strict = false } = {}) {
  const value = {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    loginWithGoogle: vi.fn(),
    ...auth,
  }
  const tree = (
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/auth/google/callback']}>
        <Routes>
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
          <Route path="/auth/google/otp" element={<OtpStub />} />
          <Route path="/login/2fa" element={<TwoFactorStub />} />
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
          <Route path="/" element={<p>Trang chủ</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
  render(strict ? <StrictMode>{tree}</StrictMode> : tree)
  return value
}

describe('GoogleCallbackPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('render_WhileProcessing_ShowsStatusMessage', () => {
    authApi.getGoogleChallenge.mockImplementation(() => new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(/đang hoàn tất đăng nhập google/i)
  })

  it('mount_RequiresOtp_GoesToOtpPageCarryingChallenge', async () => {
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: true })
    renderPage()

    expect(await screen.findByText('Trang OTP Google ggg')).toBeInTheDocument()
  })

  it('mount_NoOtpNeededAndTokenReturned_GoesToRoleHome', async () => {
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: false })
    const loginWithGoogle = vi.fn().mockResolvedValue({ type: 'token', data: { roles: ['Executor'] } })
    renderPage({ auth: { loginWithGoogle } })

    expect(await screen.findByText('Trang Executor')).toBeInTheDocument()
    expect(loginWithGoogle).toHaveBeenCalledWith(GOOGLE_ID)
  })

  it('mount_RoleWithoutOwnHome_GoesToHomePage', async () => {
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: false })
    const loginWithGoogle = vi.fn().mockResolvedValue({ type: 'token', data: { roles: ['User'] } })
    renderPage({ auth: { loginWithGoogle } })

    expect(await screen.findByText('Trang chủ')).toBeInTheDocument()
  })

  it('mount_AccountHasTwoFactor_GoesToTwoFactorPageCarryingChallenge', async () => {
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: false })
    const loginWithGoogle = vi
      .fn()
      .mockResolvedValue({ type: 'challenge', data: { challengeId: 'c'.repeat(32), method: 'Email' } })
    renderPage({ auth: { loginWithGoogle } })

    expect(await screen.findByText('Trang 2FA ccc')).toBeInTheDocument()
  })

  it('mount_UnderStrictMode_CallsServerOnlyOnce', async () => {
    // BE chỉ cho dùng challenge một lần, mà StrictMode ở dev chạy effect hai lần
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: false })
    const loginWithGoogle = vi.fn().mockResolvedValue({ type: 'token', data: { roles: ['Executor'] } })
    renderPage({ auth: { loginWithGoogle }, strict: true })

    expect(await screen.findByText('Trang Executor')).toBeInTheDocument()
    expect(authApi.getGoogleChallenge).toHaveBeenCalledTimes(1)
    expect(loginWithGoogle).toHaveBeenCalledTimes(1)
  })

  it('mount_AlreadyAuthenticated_RedirectsToRoleHomeWithoutCallingServer', () => {
    renderPage({ auth: { isAuthenticated: true, user: { roles: ['Executor'] } } })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
    expect(authApi.getGoogleChallenge).not.toHaveBeenCalled()
  })

  it('mount_ChallengeLookupFails400_ShowsVietnameseErrorWithBackToLoginLink', async () => {
    authApi.getGoogleChallenge.mockRejectedValue(apiError(400))
    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/hết hạn hoặc không hợp lệ/i)
    expect(screen.getByRole('link', { name: /quay lại đăng nhập/i })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('mount_CompleteFails409_ShowsAccountChangedError', async () => {
    authApi.getGoogleChallenge.mockResolvedValue({ challengeId: GOOGLE_ID, expiresAt: 'x', requiresOtp: false })
    const loginWithGoogle = vi.fn().mockRejectedValue(apiError(409))
    renderPage({ auth: { loginWithGoogle } })

    expect(await screen.findByRole('alert')).toHaveTextContent(/đã thay đổi/i)
  })

  it('mount_NetworkFailure_ShowsConnectionMessage', async () => {
    authApi.getGoogleChallenge.mockRejectedValue(apiError(null))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })
})
