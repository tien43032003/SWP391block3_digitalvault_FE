import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import GoogleOtpPage from './GoogleOtpPage'

vi.mock('../../api/authApi')

const challenge = { challengeId: 'g'.repeat(32), expiresAt: '2026-12-02T10:05:00Z' }
const apiError = (status) => Object.assign(new Error('x'), { status })

function TwoFactorStub() {
  const { state } = useLocation()
  return <p>Trang 2FA {state?.challenge?.challengeId?.slice(0, 3)}</p>
}

function renderPage({ auth = {}, state = { challenge } } = {}) {
  const value = {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    verifyGoogleOtp: vi.fn(),
    ...auth,
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/auth/google/otp', state }]}>
        <Routes>
          <Route path="/auth/google/otp" element={<GoogleOtpPage />} />
          <Route path="/login/2fa" element={<TwoFactorStub />} />
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
          <Route path="/" element={<p>Trang chủ</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const codeInput = () => screen.getByLabelText('Mã xác nhận')
const confirmButton = () => screen.getByRole('button', { name: 'Xác nhận' })

describe('GoogleOtpPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('render_Always_ShowsHeadingAndOneTimeCodeInput', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /xác nhận email/i })).toBeInTheDocument()
    expect(codeInput()).toHaveAttribute('autocomplete', 'one-time-code')
    expect(codeInput()).toHaveAttribute('inputmode', 'numeric')
    expect(codeInput()).toHaveAttribute('maxlength', '6')
    expect(codeInput()).toHaveFocus()
  })

  it('render_NoChallengeInState_RedirectsToLogin', () => {
    renderPage({ state: null })

    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument()
  })

  it('render_AlreadyAuthenticated_RedirectsToRoleHome', () => {
    renderPage({ auth: { isAuthenticated: true, user: { roles: ['Executor'] } } })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
  })

  it('render_WhileLoading_ShowsSpinnerNotForm', () => {
    renderPage({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByLabelText('Mã xác nhận')).not.toBeInTheDocument()
  })

  it('backLink_Always_PointsToLogin', () => {
    renderPage()

    expect(screen.getByRole('link', { name: /quay lại đăng nhập/i })).toHaveAttribute('href', '/login')
  })

  it('codeInput_TypeNonDigits_KeepsOnlyDigits', async () => {
    renderPage()

    await userEvent.type(codeInput(), '12 a-34')

    expect(codeInput()).toHaveValue('1234')
  })

  it('submit_IncompleteCode_ShowsErrorAndSkipsRequest', async () => {
    const auth = renderPage()

    await userEvent.type(codeInput(), '123')
    await userEvent.click(confirmButton())

    expect(screen.getByText('Mã gồm đúng 6 chữ số')).toBeInTheDocument()
    expect(auth.verifyGoogleOtp).not.toHaveBeenCalled()
  })

  it('submit_ValidCode_CallsVerifyGoogleOtpAndGoesToRoleHome', async () => {
    const verifyGoogleOtp = vi.fn().mockResolvedValue({ type: 'token', data: { roles: ['Executor'] } })
    renderPage({ auth: { verifyGoogleOtp } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(verifyGoogleOtp).toHaveBeenCalledWith(challenge.challengeId, '123456')
    expect(await screen.findByText('Trang Executor')).toBeInTheDocument()
  })

  it('submit_AccountHasTwoFactor_GoesToTwoFactorPageCarryingChallenge', async () => {
    const verifyGoogleOtp = vi
      .fn()
      .mockResolvedValue({ type: 'challenge', data: { challengeId: 'c'.repeat(32), method: 'TOTP' } })
    renderPage({ auth: { verifyGoogleOtp } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(await screen.findByText('Trang 2FA ccc')).toBeInTheDocument()
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    const verifyGoogleOtp = vi.fn(() => new Promise((r) => (resolve = r)))
    renderPage({ auth: { verifyGoogleOtp } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())
    expect(screen.getByRole('button', { name: /đang xác nhận/i })).toBeDisabled()
    await userEvent.type(codeInput(), '{Enter}')

    expect(verifyGoogleOtp).toHaveBeenCalledTimes(1)
    await act(async () => resolve({ type: 'token', data: { roles: ['Executor'] } }))
  })

  it('submit_WrongCode400_ShowsVietnameseErrorClearsInputAndReenablesButton', async () => {
    const verifyGoogleOtp = vi.fn().mockRejectedValue(apiError(400))
    renderPage({ auth: { verifyGoogleOtp } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/không đúng hoặc đã hết hạn/i)
    expect(codeInput()).toHaveValue('')
    expect(confirmButton()).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    const verifyGoogleOtp = vi.fn().mockRejectedValue(apiError(null))
    renderPage({ auth: { verifyGoogleOtp } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })

  describe('resend', () => {
    it('resendButton_JustAfterArriving_IsDisabledWithCountdown', () => {
      renderPage()

      expect(screen.getByRole('button', { name: /gửi lại mã sau 60s/i })).toBeDisabled()
    })

    it('resendButton_AfterCooldown_BecomesEnabled', () => {
      vi.useFakeTimers()
      renderPage()

      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeEnabled()
    })

    it('resendButton_Click_ShowsNoticeRestartsCooldownAndUsesNewChallengeId', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.resendGoogleOtp.mockResolvedValue({ challengeId: 'h'.repeat(32), expiresAt: 'x' })
      const verifyGoogleOtp = vi.fn().mockResolvedValue({ type: 'token', data: { roles: ['Executor'] } })
      renderPage({ auth: { verifyGoogleOtp } })
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(authApi.resendGoogleOtp).toHaveBeenCalledWith(challenge.challengeId)
      expect(await screen.findByText(/đã gửi lại mã/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /gửi lại mã sau 60s/i })).toBeDisabled()

      await userEvent.type(codeInput(), '123456')
      await userEvent.click(confirmButton())
      expect(verifyGoogleOtp).toHaveBeenCalledWith('h'.repeat(32), '123456')
    })

    it('resendButton_Status429_ShowsWaitMessage', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.resendGoogleOtp.mockRejectedValue(apiError(429))
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    })
  })
})
