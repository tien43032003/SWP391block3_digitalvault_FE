import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import RegisterPage from './RegisterPage'

vi.mock('../../api/authApi')

const challenge = { challengeId: 'c'.repeat(32), expiresInSeconds: 300, message: 'ok' }
const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

// Trang đích giả: cho thấy dữ liệu được mang sang bước nhập OTP
function VerifyStub() {
  const { state } = useLocation()
  return (
    <p>
      Trang OTP {state?.challenge?.challengeId?.slice(0, 3)} {state?.form?.email}
    </p>
  )
}

function renderPage({ auth = {}, state } = {}) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/register', state }]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register/verify" element={<VerifyStub />} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

async function fillForm(user, overrides = {}) {
  const values = {
    name: '  Nguyễn Văn An  ',
    email: '  an@example.com  ',
    password: 'MatKhauDai123',
    confirm: 'MatKhauDai123',
    ...overrides,
  }
  await user.type(screen.getByLabelText('Họ và tên'), values.name)
  await user.type(screen.getByLabelText('Email'), values.email)
  await user.type(screen.getByLabelText('Mật khẩu'), values.password)
  await user.type(screen.getByLabelText('Nhập lại mật khẩu'), values.confirm)
}

const submitButton = () => screen.getByRole('button', { name: 'Tạo tài khoản' })

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('render_Always_ShowsHeadingFieldsAndSubmitButton', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /tạo tài khoản/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Họ và tên')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument()
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toBeInTheDocument()
    expect(submitButton()).toBeEnabled()
  })

  it('render_Always_FieldsHaveBrowserAutofillAttributes', () => {
    renderPage()

    expect(screen.getByLabelText('Họ và tên')).toHaveAttribute('autocomplete', 'name')
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Họ và tên')).toHaveFocus()
  })

  it('render_Always_PasswordFieldShowsMinimumLengthHint', () => {
    renderPage()

    expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription(/tối thiểu 12 ký tự/i)
  })

  it('render_Always_ShowsLinkToLogin', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login')
  })

  it('render_Always_ShowsRegisterWithGoogleLink', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Đăng ký với Google' })).toHaveAttribute(
      'href',
      expect.stringContaining('/api/auth/google/start'),
    )
  })

  it('render_WithPrefillState_FillsNameAndEmailButNotPasswords', () => {
    renderPage({ state: { prefill: { fullName: 'An', email: 'an@example.com' } } })

    expect(screen.getByLabelText('Họ và tên')).toHaveValue('An')
    expect(screen.getByLabelText('Email')).toHaveValue('an@example.com')
    expect(screen.getByLabelText('Mật khẩu')).toHaveValue('')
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

  it('passwordToggle_Click_RevealsAndHidesBothPasswordFields', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toHaveAttribute('type', 'text')

    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }))
    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toHaveAttribute('type', 'password')
  })

  it('submit_EmptyForm_ShowsFieldErrorsFocusesFirstFieldAndSkipsRequest', async () => {
    renderPage()

    await userEvent.click(submitButton())

    expect(screen.getByLabelText('Họ và tên')).toHaveAccessibleDescription('Nhập họ tên')
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Nhập email')
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toHaveAccessibleDescription('Nhập lại mật khẩu')
    expect(screen.getByLabelText('Họ và tên')).toHaveFocus()
    expect(authApi.requestRegister).not.toHaveBeenCalled()
  })

  it('submit_PasswordsDiffer_ShowsMismatchErrorAndSkipsRequest', async () => {
    renderPage()

    await fillForm(userEvent, { confirm: 'KhacHoanToan123' })
    await userEvent.click(submitButton())

    expect(screen.getByLabelText('Nhập lại mật khẩu')).toHaveAccessibleDescription('Mật khẩu nhập lại chưa khớp')
    expect(authApi.requestRegister).not.toHaveBeenCalled()
  })

  it('submit_ShortPassword_ShowsLengthErrorIncludingHint', async () => {
    renderPage()

    await fillForm(userEvent, { password: 'ngan', confirm: 'ngan' })
    await userEvent.click(submitButton())

    expect(screen.getByLabelText('Mật khẩu')).toHaveAccessibleDescription(/mật khẩu cần tối thiểu 12 ký tự/i)
    expect(authApi.requestRegister).not.toHaveBeenCalled()
  })

  it('submit_ValidForm_CallsRequestRegisterWithTrimmedNameAndEmail', async () => {
    authApi.requestRegister.mockResolvedValue(challenge)
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(authApi.requestRegister).toHaveBeenCalledWith({
      fullName: 'Nguyễn Văn An',
      email: 'an@example.com',
      password: 'MatKhauDai123',
      confirmPassword: 'MatKhauDai123',
    })
  })

  it('submit_Success_NavigatesToVerifyStepCarryingChallengeAndForm', async () => {
    authApi.requestRegister.mockResolvedValue(challenge)
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(await screen.findByText(/trang otp ccc an@example\.com/i)).toBeInTheDocument()
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    authApi.requestRegister.mockImplementation(() => new Promise((r) => (resolve = r)))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())
    expect(screen.getByRole('button', { name: /đang gửi mã/i })).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Nhập lại mật khẩu'), '{Enter}')

    expect(authApi.requestRegister).toHaveBeenCalledTimes(1)
    await act(async () => resolve(challenge))
  })

  it('submit_EmailExists409_ShowsErrorOnEmailFieldAndFocusesIt', async () => {
    authApi.requestRegister.mockRejectedValue(apiError(409, 'EMAIL_ALREADY_EXISTS'))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(/email này đã được đăng ký/i)
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(submitButton()).toBeEnabled()
  })

  it('submit_Status429_ShowsWaitAlertAndKeepsFormValues', async () => {
    authApi.requestRegister.mockRejectedValue(apiError(429))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    // Ô type="email" tự cắt khoảng trắng hai đầu theo chuẩn HTML
    expect(screen.getByLabelText('Email')).toHaveValue('an@example.com')
    expect(screen.getByLabelText('Mật khẩu')).toHaveValue('MatKhauDai123')
    expect(submitButton()).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    authApi.requestRegister.mockRejectedValue(Object.assign(new Error('x'), { status: null }))
    renderPage()

    await fillForm(userEvent)
    await userEvent.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
  })

  it('render_Always_DoesNotClaimEncryptionOrMakeUpStatistics', () => {
    renderPage()

    expect(document.body.textContent).not.toMatch(/mã hoá|mã hóa|\d+\s*%/i)
  })
})
