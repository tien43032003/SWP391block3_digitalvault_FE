import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import TwoFactorPage from './TwoFactorPage'

vi.mock('../../api/authApi')

const emailChallenge = { challengeId: 'c-1', method: 'Email', expiresAt: '2026-12-02T10:05:00Z', requiresTwoFactor: true }
const totpChallenge = { ...emailChallenge, method: 'TOTP' }
const apiError = (status, message = 'x') => Object.assign(new Error(message), { status })

function renderPage({ challenge = emailChallenge, from, auth = {} } = {}) {
  const value = {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    completeTwoFactor: vi.fn().mockResolvedValue(undefined),
    ...auth,
  }
  const state = challenge ? { challenge, from } : undefined
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/login/2fa', state }]}>
        <Routes>
          <Route path="/login/2fa" element={<TwoFactorPage />} />
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
          <Route path="/protected" element={<p>Trang được bảo vệ</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const codeInput = () => screen.getByLabelText('Mã xác thực')

describe('TwoFactorPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('render_EmailChallenge_ShowsHeadingEmailHintAndResendButton', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /xác thực hai bước/i })).toBeInTheDocument()
    expect(screen.getByText(/tới email của bạn/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /gửi lại mã/i })).toBeInTheDocument()
  })

  it('render_TotpChallenge_ShowsAuthenticatorHintAndNoResendButton', () => {
    renderPage({ challenge: totpChallenge })

    expect(screen.getByText(/ứng dụng xác thực/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /gửi lại mã/i })).not.toBeInTheDocument()
  })

  it('render_Always_CodeInputHasOneTimeCodeAttributes', () => {
    renderPage()

    expect(codeInput()).toHaveAttribute('autocomplete', 'one-time-code')
    expect(codeInput()).toHaveAttribute('inputmode', 'numeric')
    expect(codeInput()).toHaveAttribute('maxlength', '6')
    expect(codeInput()).toHaveFocus()
  })

  it('render_NoChallengeInState_RedirectsToLogin', () => {
    renderPage({ challenge: null })

    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument()
  })

  it('render_AlreadyAuthenticated_RedirectsToRoleHome', () => {
    renderPage({ auth: { isAuthenticated: true, user: { roles: ['Executor'] } } })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
  })

  it('render_AlreadyAuthenticatedWithFrom_RedirectsBackToFrom', () => {
    renderPage({
      from: { pathname: '/protected' },
      auth: { isAuthenticated: true, user: { roles: ['Executor'] } },
    })

    expect(screen.getByText('Trang được bảo vệ')).toBeInTheDocument()
  })

  it('render_AuthenticatedWithAnotherRolesReturnPath_RedirectsToRoleHome', () => {
    renderPage({
      from: { pathname: '/verifier/handovers' },
      auth: { isAuthenticated: true, user: { roles: ['Executor'] } },
    })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
  })

  it('render_WhileLoading_ShowsSpinnerNotForm', () => {
    renderPage({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByLabelText('Mã xác thực')).not.toBeInTheDocument()
  })

  it('codeInput_TypeNonDigits_KeepsOnlyDigits', async () => {
    renderPage()

    await userEvent.type(codeInput(), '12 a-34')

    expect(codeInput()).toHaveValue('1234')
  })

  it('submit_IncompleteCode_ShowsErrorAndDoesNotCallApi', async () => {
    const auth = renderPage()

    await userEvent.type(codeInput(), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))

    expect(screen.getByText('Mã gồm đúng 6 chữ số')).toBeInTheDocument()
    expect(codeInput()).toHaveAttribute('aria-invalid', 'true')
    expect(auth.completeTwoFactor).not.toHaveBeenCalled()
  })

  it('submit_ValidCode_CallsCompleteTwoFactorWithChallengeId', async () => {
    const auth = renderPage()

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))

    expect(auth.completeTwoFactor).toHaveBeenCalledWith('c-1', '123456')
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    const completeTwoFactor = vi.fn(() => new Promise((r) => (resolve = r)))
    renderPage({ auth: { completeTwoFactor } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))
    const busy = screen.getByRole('button', { name: /đang xác nhận/i })
    expect(busy).toBeDisabled()
    await userEvent.type(codeInput(), '{Enter}')

    expect(completeTwoFactor).toHaveBeenCalledTimes(1)
    await act(async () => resolve())
  })

  it('submit_WrongCode400_ShowsVietnameseErrorClearsInputAndReenablesButton', async () => {
    const completeTwoFactor = vi.fn().mockRejectedValue(apiError(400, 'Invalid or expired 2FA code.'))
    renderPage({ auth: { completeTwoFactor } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/không đúng hoặc đã hết hạn/i)
    expect(alert).not.toHaveTextContent(/invalid/i)
    expect(codeInput()).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    const completeTwoFactor = vi.fn().mockRejectedValue(apiError(null))
    renderPage({ auth: { completeTwoFactor } })

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })

  it('backLink_Always_PointsToLogin', () => {
    renderPage()

    expect(screen.getByRole('link', { name: /quay lại đăng nhập/i })).toHaveAttribute('href', '/login')
  })

  describe('resend', () => {
    it('resendButton_JustAfterArriving_IsDisabledWithCountdown', () => {
      renderPage()

      const button = screen.getByRole('button', { name: /gửi lại mã sau 60s/i })
      expect(button).toBeDisabled()
    })

    it('resendButton_AfterCooldown_BecomesEnabled', () => {
      vi.useFakeTimers()
      renderPage()

      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeEnabled()
    })

    it('resendButton_Click_CallsApiShowsConfirmationAndRestartsCooldown', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.resend2fa.mockResolvedValue({ ...emailChallenge, expiresAt: '2026-12-02T10:10:00Z' })
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(authApi.resend2fa).toHaveBeenCalledWith('c-1')
      expect(await screen.findByText(/đã gửi lại mã/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /gửi lại mã sau 60s/i })).toBeDisabled()
    })

    it('resendButton_Status429_ShowsWaitMessage', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.resend2fa.mockRejectedValue(apiError(429))
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    })
  })
})
