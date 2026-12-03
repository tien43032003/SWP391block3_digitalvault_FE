import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import ResetPasswordPage from './ResetPasswordPage'

vi.mock('../../api/authApi')

const EMAIL = 'an@example.com'
const NEW_PASSWORD = 'MatKhauMoiDai1'
const apiError = (status) => Object.assign(new Error('x'), { status })

function LoginStub() {
  const { state } = useLocation()
  return <p>Trang đăng nhập {state?.notice}</p>
}

function ForgotStub() {
  const { state } = useLocation()
  return <p>Trang quên mật khẩu {state?.prefill?.email}</p>
}

function renderPage({ auth = {}, state = { email: EMAIL } } = {}) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/forgot-password/reset', state }]}>
        <Routes>
          <Route path="/forgot-password/reset" element={<ResetPasswordPage />} />
          <Route path="/forgot-password" element={<ForgotStub />} />
          <Route path="/login" element={<LoginStub />} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const codeInput = () => screen.getByLabelText('Mã xác thực')
const passwordInput = () => screen.getByLabelText('Mật khẩu mới')
const confirmInput = () => screen.getByLabelText('Nhập lại mật khẩu mới')
const submitButton = () => screen.getByRole('button', { name: 'Đặt lại mật khẩu' })

async function fillForm(user, { code = '123456', password = NEW_PASSWORD, confirm = NEW_PASSWORD } = {}) {
  await user.type(codeInput(), code)
  await user.type(passwordInput(), password)
  await user.type(confirmInput(), confirm)
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('render_Always_ShowsHeadingEmailAndFields', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /đặt lại mật khẩu/i })).toBeInTheDocument()
    expect(screen.getByText(EMAIL)).toBeInTheDocument()
    expect(codeInput()).toBeInTheDocument()
    expect(passwordInput()).toBeInTheDocument()
    expect(confirmInput()).toBeInTheDocument()
  })

  it('render_Always_FieldsHaveBrowserAutofillAttributes', () => {
    renderPage()

    expect(codeInput()).toHaveAttribute('autocomplete', 'one-time-code')
    expect(codeInput()).toHaveAttribute('inputmode', 'numeric')
    expect(codeInput()).toHaveAttribute('maxlength', '6')
    expect(passwordInput()).toHaveAttribute('autocomplete', 'new-password')
    expect(confirmInput()).toHaveAttribute('autocomplete', 'new-password')
    expect(codeInput()).toHaveFocus()
  })

  it('render_Always_PasswordFieldShowsMinimumLengthHint', () => {
    renderPage()

    expect(passwordInput()).toHaveAccessibleDescription(/tối thiểu 12 ký tự/i)
  })

  it('render_NoEmailInState_RedirectsBackToForgotPassword', () => {
    renderPage({ state: null })

    expect(screen.getByText(/trang quên mật khẩu/i)).toBeInTheDocument()
  })

  it('render_AlreadyAuthenticated_RedirectsToRoleHome', () => {
    renderPage({ auth: { isAuthenticated: true, user: { roles: ['Executor'] } } })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
  })

  it('render_WhileLoading_ShowsSpinnerNotForm', () => {
    renderPage({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByLabelText('Mã xác thực')).not.toBeInTheDocument()
  })

  it('changeEmailLink_Click_GoesBackToForgotPasswordWithEmailPrefilled', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('link', { name: /đổi email/i }))

    expect(screen.getByText(`Trang quên mật khẩu ${EMAIL}`)).toBeInTheDocument()
  })

  it('codeInput_TypeNonDigits_KeepsOnlyDigits', async () => {
    renderPage()

    await userEvent.type(codeInput(), '12 a-34')

    expect(codeInput()).toHaveValue('1234')
  })

  it('passwordToggle_Click_RevealsAndHidesBothPasswordFields', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
    expect(passwordInput()).toHaveAttribute('type', 'text')
    expect(confirmInput()).toHaveAttribute('type', 'text')

    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }))
    expect(passwordInput()).toHaveAttribute('type', 'password')
    expect(confirmInput()).toHaveAttribute('type', 'password')
  })

  it('submit_EmptyForm_ShowsFieldErrorsFocusesCodeAndSkipsRequest', async () => {
    renderPage()

    await userEvent.click(submitButton())

    expect(codeInput()).toHaveAccessibleDescription('Nhập mã xác thực')
    expect(passwordInput()).toHaveAccessibleDescription(/nhập mật khẩu mới/i)
    expect(confirmInput()).toHaveAccessibleDescription('Nhập lại mật khẩu mới')
    expect(codeInput()).toHaveFocus()
    expect(authApi.resetPassword).not.toHaveBeenCalled()
  })

  it('submit_PasswordsDiffer_ShowsMismatchErrorAndSkipsRequest', async () => {
    renderPage()

    await fillForm(userEvent, { confirm: 'KhacHoanToan123' })
    await userEvent.click(submitButton())

    expect(confirmInput()).toHaveAccessibleDescription('Mật khẩu nhập lại chưa khớp')
    expect(authApi.resetPassword).not.toHaveBeenCalled()
  })

  it('submit_ShortPassword_ShowsLengthError', async () => {
    renderPage()

    await fillForm(userEvent, { password: 'ngan', confirm: 'ngan' })
    await userEvent.click(submitButton())

    expect(passwordInput()).toHaveAccessibleDescription(/mật khẩu cần tối thiểu 12 ký tự/i)
    expect(authApi.resetPassword).not.toHaveBeenCalled()
  })

  it('submit_ValidForm_CallsResetPasswordWithEmailCodeAndNewPassword', async () => {
    authApi.resetPassword.mockResolvedValue({ message: 'ok' })
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(authApi.resetPassword).toHaveBeenCalledWith({
      email: EMAIL,
      code: '123456',
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    })
  })

  it('submit_Success_GoesToLoginWithSuccessNotice', async () => {
    authApi.resetPassword.mockResolvedValue({ message: 'ok' })
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(await screen.findByText(/trang đăng nhập đặt lại mật khẩu thành công/i)).toBeInTheDocument()
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    authApi.resetPassword.mockImplementation(() => new Promise((r) => (resolve = r)))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())
    expect(screen.getByRole('button', { name: /đang đặt lại/i })).toBeDisabled()
    await userEvent.type(confirmInput(), '{Enter}')

    expect(authApi.resetPassword).toHaveBeenCalledTimes(1)
    await act(async () => resolve({}))
  })

  it('submit_WrongCode400_ShowsAlertClearsOnlyCodeAndKeepsPasswords', async () => {
    authApi.resetPassword.mockRejectedValue(apiError(400))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/không đúng hoặc đã hết hạn/i)
    expect(codeInput()).toHaveValue('')
    expect(alert).toHaveFocus()
    expect(passwordInput()).toHaveValue(NEW_PASSWORD)
    expect(confirmInput()).toHaveValue(NEW_PASSWORD)
    expect(submitButton()).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    authApi.resetPassword.mockRejectedValue(apiError(null))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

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

    it('resendButton_Click_RequestsNewCodeShowsNoticeAndRestartsCooldown', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.requestPasswordReset.mockResolvedValue({ expiresInSeconds: 300 })
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(authApi.requestPasswordReset).toHaveBeenCalledWith(EMAIL)
      expect(await screen.findByText(/đã gửi lại mã/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /gửi lại mã sau 60s/i })).toBeDisabled()
    })

    it('resendButton_Status429_ShowsWaitMessage', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.requestPasswordReset.mockRejectedValue(apiError(429))
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    })
  })
})
