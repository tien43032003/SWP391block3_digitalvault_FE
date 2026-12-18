import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthContext } from '../../contexts/authContextValue'
import LoginPage from './LoginPage'

// Trang đích giả: hiển thị dữ liệu challenge được mang theo khi chuyển sang bước 2FA
function TwoFactorStub() {
  const location = useLocation()
  return <p>Trang 2FA {location.state?.challenge?.challengeId}</p>
}

function renderLogin({ auth = {}, state } = {}) {
  const value = {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    login: vi.fn(),
    completeTwoFactor: vi.fn(),
    logout: vi.fn(),
    ...auth,
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/2fa" element={<TwoFactorStub />} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
          <Route path="/verifier/handovers" element={<p>Trang Verifier</p>} />
          <Route path="/protected" element={<p>Trang được bảo vệ</p>} />
          <Route path="/" element={<p>Trang chủ</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const tokenResult = (roles, sessionRoles = roles) => ({
  type: 'token',
  data: { userId: 1, roles },
  user: { userId: 1, roles: sessionRoles },
})
const apiError = (status, message = 'x') => Object.assign(new Error(message), { status })

async function fillAndSubmit(user, email = 'an@example.com', password = 'MatKhau123') {
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Mật khẩu'), password)
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))
}

describe('LoginPage', () => {
  it('render_Always_ShowsHeadingFieldsAndSubmitButton', () => {
    renderLogin()

    expect(screen.getByRole('heading', { level: 1, name: /chào mừng bạn quay lại/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled()
  })

  it('render_Always_FieldsHaveBrowserAutofillAttributes', () => {
    renderLogin()

    const email = screen.getByLabelText('Email')
    const password = screen.getByLabelText('Mật khẩu')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'username')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(email).toHaveFocus()
  })

  it('render_Always_ShowsLinksToForgotPasswordAndRegister', () => {
    renderLogin()

    expect(screen.getByRole('link', { name: /quên mật khẩu/i })).toHaveAttribute('href', '/forgot-password')
    expect(screen.getByRole('link', { name: 'Đăng ký' })).toHaveAttribute('href', '/register')
  })

  it('render_Always_ShowsContinueWithGoogleLink', () => {
    renderLogin()

    expect(screen.getByRole('link', { name: 'Tiếp tục với Google' })).toHaveAttribute(
      'href',
      expect.stringContaining('/api/auth/google/start'),
    )
  })

  it('render_WithNoticeInState_ShowsItAsStatusMessage', () => {
    renderLogin({ state: { notice: 'Tạo tài khoản thành công. Hãy đăng nhập để tiếp tục.' } })

    expect(screen.getByRole('status')).toHaveTextContent('Tạo tài khoản thành công')
  })

  it('render_WithoutNotice_ShowsNoStatusMessage', () => {
    renderLogin()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('render_Always_ShowsThreeValueHighlightsBesideTheForm', () => {
    renderLogin()
    const list = screen.getByRole('list', { name: /điểm nổi bật/i })

    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(within(list).getByText(/lưu trữ có tổ chức/i)).toBeInTheDocument()
    expect(within(list).getByText(/xác minh pháp lý/i)).toBeInTheDocument()
    expect(within(list).getByText(/nhật ký minh bạch/i)).toBeInTheDocument()
  })

  it('render_Always_DoesNotClaimEncryptionOrMakeUpStatistics', () => {
    renderLogin()

    expect(document.body.textContent).not.toMatch(/mã hoá|mã hóa|\d+\s*%/i)
  })

  it('passwordToggle_Click_RevealsAndHidesPassword', async () => {
    renderLogin()
    const password = screen.getByLabelText('Mật khẩu')
    expect(password).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ẩn mật khẩu' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('submit_EmptyForm_ShowsFieldErrorsFocusesEmailAndSkipsRequest', async () => {
    const auth = renderLogin()

    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }))

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Nhập email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription('Nhập mật khẩu')
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('submit_MalformedEmail_ShowsFormatError', async () => {
    const auth = renderLogin()

    await fillAndSubmit(userEvent, 'khong-phai-email')

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email chưa đúng định dạng')
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('submit_ValidInput_CallsLoginWithTrimmedEmailAndPassword', async () => {
    const auth = renderLogin()
    auth.login.mockResolvedValue(tokenResult(['Executor']))

    await fillAndSubmit(userEvent, '  an@example.com  ', 'MatKhau123')

    expect(auth.login).toHaveBeenCalledWith('an@example.com', 'MatKhau123')
  })

  it('submit_LoginReturnsToken_RedirectsToRoleHome', async () => {
    const auth = renderLogin()
    auth.login.mockResolvedValue(tokenResult(['Executor']))

    await fillAndSubmit(userEvent)

    expect(await screen.findByText('Trang Executor')).toBeInTheDocument()
  })

  it('submit_UserCameFromProtectedPage_RedirectsBackThere', async () => {
    const auth = renderLogin({ state: { from: { pathname: '/protected' } } })
    auth.login.mockResolvedValue(tokenResult(['Executor']))

    await fillAndSubmit(userEvent)

    expect(await screen.findByText('Trang được bảo vệ')).toBeInTheDocument()
  })

  it.each([
    ['/verifier/handovers', 'LegalVerifier', 'Executor', 'Trang Executor'],
    ['/executor/handovers', 'Executor', 'LegalVerifier', 'Trang Verifier'],
  ])('submit_ReturnPath %s BelongsToAnotherRole_UsesCurrentAccountHome', async (pathname, tokenRole, sessionRole, page) => {
    const auth = renderLogin({ state: { from: { pathname } } })
    auth.login.mockResolvedValue(tokenResult([tokenRole], [sessionRole]))

    await fillAndSubmit(userEvent)

    expect(await screen.findByText(page)).toBeInTheDocument()
  })

  it('submit_LoginReturnsChallenge_GoesToTwoFactorStepWithChallenge', async () => {
    const auth = renderLogin()
    const challengeId = 'c'.repeat(32)
    auth.login.mockResolvedValue({ type: 'challenge', data: { challengeId, method: 'Email' } })

    await fillAndSubmit(userEvent)

    expect(await screen.findByText(`Trang 2FA ${challengeId}`)).toBeInTheDocument()
  })

  it('submit_WrongPassword_ShowsAlertKeepsEmailAndReenablesButton', async () => {
    const auth = renderLogin()
    auth.login.mockRejectedValue(apiError(401, 'Invalid credentials.'))

    await fillAndSubmit(userEvent)

    expect(await screen.findByRole('alert')).toHaveTextContent(/email hoặc mật khẩu không đúng/i)
    expect(screen.queryByText(/invalid credentials/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('an@example.com')
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    const auth = renderLogin()
    auth.login.mockRejectedValue(apiError(null))

    await fillAndSubmit(userEvent)

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })

  it('typing_AfterServerError_ClearsTheAlert', async () => {
    const auth = renderLogin()
    auth.login.mockRejectedValue(apiError(401))
    await fillAndSubmit(userEvent)
    await screen.findByRole('alert')

    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'x')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('submit_RequestInFlight_ShowsBusyStateAndBlocksDuplicateSubmit', async () => {
    const auth = renderLogin()
    let resolveLogin
    auth.login.mockReturnValue(new Promise((resolve) => (resolveLogin = resolve)))

    await fillAndSubmit(userEvent)

    const button = screen.getByRole('button', { name: /đang đăng nhập/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly')
    expect(auth.login).toHaveBeenCalledTimes(1)

    await act(async () => resolveLogin(tokenResult(['LegalVerifier'])))
    expect(await screen.findByText('Trang Verifier')).toBeInTheDocument()
  })

  it('render_AlreadyAuthenticated_RedirectsStraightToRoleHome', () => {
    renderLogin({ auth: { isAuthenticated: true, user: { userId: 1, roles: ['LegalVerifier'] } } })

    expect(screen.getByText('Trang Verifier')).toBeInTheDocument()
  })

  it('render_SessionStillRestoring_ShowsLoadingInsteadOfForm', () => {
    renderLogin({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })
})
