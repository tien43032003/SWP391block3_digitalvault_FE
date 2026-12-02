import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import ForgotPasswordPage from './ForgotPasswordPage'

vi.mock('../../api/authApi')

const apiError = (status) => Object.assign(new Error('x'), { status })

// Trang đích giả: cho thấy email được mang sang bước đặt lại mật khẩu
function ResetStub() {
  const { state } = useLocation()
  return <p>Trang đặt lại {state?.email}</p>
}

function renderPage({ auth = {}, state } = {}) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/forgot-password', state }]}>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/forgot-password/reset" element={<ResetStub />} />
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const emailInput = () => screen.getByLabelText('Email')
const submitButton = () => screen.getByRole('button', { name: 'Gửi mã' })

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('render_Always_ShowsHeadingEmailFieldAndSubmitButton', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /quên mật khẩu/i })).toBeInTheDocument()
    expect(emailInput()).toBeInTheDocument()
    expect(submitButton()).toBeEnabled()
  })

  it('render_Always_EmailFieldHasBrowserAutofillAttributesAndFocus', () => {
    renderPage()

    expect(emailInput()).toHaveAttribute('type', 'email')
    expect(emailInput()).toHaveAttribute('autocomplete', 'email')
    expect(emailInput()).toHaveFocus()
  })

  it('render_Always_ExplainsInNeutralWordsWithoutPromisingAnAccountExists', () => {
    renderPage()

    expect(screen.getByText(/nếu email có tài khoản/i)).toBeInTheDocument()
  })

  it('render_Always_ShowsLinkBackToLogin', () => {
    renderPage()

    expect(screen.getByRole('link', { name: /quay lại đăng nhập/i })).toHaveAttribute('href', '/login')
  })

  it('render_WithPrefillState_FillsEmail', () => {
    renderPage({ state: { prefill: { email: 'an@example.com' } } })

    expect(emailInput()).toHaveValue('an@example.com')
  })

  it('render_AlreadyAuthenticated_RedirectsToRoleHome', () => {
    renderPage({ auth: { isAuthenticated: true, user: { roles: ['Executor'] } } })

    expect(screen.getByText('Trang Executor')).toBeInTheDocument()
  })

  it('render_WhileLoading_ShowsSpinnerNotForm', () => {
    renderPage({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })

  it('submit_EmptyEmail_ShowsErrorFocusesFieldAndSkipsRequest', async () => {
    renderPage()

    await userEvent.click(submitButton())

    expect(emailInput()).toHaveAccessibleDescription('Nhập email')
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput()).toHaveFocus()
    expect(authApi.requestPasswordReset).not.toHaveBeenCalled()
  })

  it('submit_MalformedEmail_ShowsFormatError', async () => {
    renderPage()

    await userEvent.type(emailInput(), 'khong-phai-email')
    await userEvent.click(submitButton())

    expect(emailInput()).toHaveAccessibleDescription('Email chưa đúng định dạng')
    expect(authApi.requestPasswordReset).not.toHaveBeenCalled()
  })

  it('submit_ValidEmail_CallsApiWithEmailAndGoesToResetStepCarryingEmail', async () => {
    authApi.requestPasswordReset.mockResolvedValue({ expiresInSeconds: 300, message: 'ok' })
    renderPage()

    await userEvent.type(emailInput(), 'an@example.com')
    await userEvent.click(submitButton())

    expect(authApi.requestPasswordReset).toHaveBeenCalledWith('an@example.com')
    expect(await screen.findByText('Trang đặt lại an@example.com')).toBeInTheDocument()
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    authApi.requestPasswordReset.mockImplementation(() => new Promise((r) => (resolve = r)))
    renderPage()

    await userEvent.type(emailInput(), 'an@example.com')
    await userEvent.click(submitButton())
    expect(screen.getByRole('button', { name: /đang gửi mã/i })).toBeDisabled()
    await userEvent.type(emailInput(), '{Enter}')

    expect(authApi.requestPasswordReset).toHaveBeenCalledTimes(1)
    await act(async () => resolve({}))
  })

  it('submit_Status429_ShowsWaitAlertAndReenablesButton', async () => {
    authApi.requestPasswordReset.mockRejectedValue(apiError(429))
    renderPage()

    await userEvent.type(emailInput(), 'an@example.com')
    await userEvent.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    expect(submitButton()).toBeEnabled()
    expect(emailInput()).toHaveValue('an@example.com')
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    authApi.requestPasswordReset.mockRejectedValue(apiError(null))
    renderPage()

    await userEvent.type(emailInput(), 'an@example.com')
    await userEvent.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })
})
