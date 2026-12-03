import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { AuthContext } from '../../contexts/authContextValue'
import RegisterVerifyPage from './RegisterVerifyPage'

vi.mock('../../api/authApi')

const challenge = { challengeId: 'c'.repeat(32), expiresInSeconds: 300, message: 'ok' }
const form = {
  fullName: 'Nguyễn Văn An',
  email: 'an@example.com',
  password: 'MatKhauDai123',
  confirmPassword: 'MatKhauDai123',
}
const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

function LoginStub() {
  const { state } = useLocation()
  return <p>Trang đăng nhập {state?.notice}</p>
}

function RegisterStub() {
  const { state } = useLocation()
  return (
    <p>
      Trang đăng ký {state?.prefill?.fullName} {state?.prefill?.email} {state?.prefill?.password ?? 'khong-co-mat-khau'}
    </p>
  )
}

function renderPage({ auth = {}, state = { challenge, form } } = {}) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[{ pathname: '/register/verify', state }]}>
        <Routes>
          <Route path="/register/verify" element={<RegisterVerifyPage />} />
          <Route path="/register" element={<RegisterStub />} />
          <Route path="/login" element={<LoginStub />} />
          <Route path="/executor/handovers" element={<p>Trang Executor</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const codeInput = () => screen.getByLabelText('Mã xác nhận')
const confirmButton = () => screen.getByRole('button', { name: 'Xác nhận' })

describe('RegisterVerifyPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('render_Always_ShowsHeadingAndTheEmailTheCodeWasSentTo', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /xác nhận email/i })).toBeInTheDocument()
    expect(screen.getByText(/an@example\.com/)).toBeInTheDocument()
  })

  it('render_Always_CodeInputHasOneTimeCodeAttributes', () => {
    renderPage()

    expect(codeInput()).toHaveAttribute('autocomplete', 'one-time-code')
    expect(codeInput()).toHaveAttribute('inputmode', 'numeric')
    expect(codeInput()).toHaveAttribute('maxlength', '6')
    expect(codeInput()).toHaveFocus()
  })

  it('render_NoStateInHistory_RedirectsBackToRegister', () => {
    renderPage({ state: null })

    expect(screen.getByText(/trang đăng ký/i)).toBeInTheDocument()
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

  it('editLink_Click_GoesBackToRegisterWithNameAndEmailButNoPassword', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('link', { name: /sửa thông tin/i }))

    expect(screen.getByText(/trang đăng ký nguyễn văn an an@example\.com khong-co-mat-khau/i)).toBeInTheDocument()
  })

  it('codeInput_TypeNonDigits_KeepsOnlyDigits', async () => {
    renderPage()

    await userEvent.type(codeInput(), '12 a-34')

    expect(codeInput()).toHaveValue('1234')
  })

  it('submit_IncompleteCode_ShowsErrorAndSkipsRequest', async () => {
    renderPage()

    await userEvent.type(codeInput(), '123')
    await userEvent.click(confirmButton())

    expect(screen.getByText('Mã gồm đúng 6 chữ số')).toBeInTheDocument()
    expect(authApi.confirmRegister).not.toHaveBeenCalled()
  })

  it('submit_ValidCode_CallsConfirmRegisterWithChallengeId', async () => {
    authApi.confirmRegister.mockResolvedValue({ userId: 1 })
    renderPage()

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(authApi.confirmRegister).toHaveBeenCalledWith(challenge.challengeId, '123456')
  })

  it('submit_Success_GoesToLoginWithSuccessNotice', async () => {
    authApi.confirmRegister.mockResolvedValue({ userId: 1 })
    renderPage()

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(await screen.findByText(/trang đăng nhập tạo tài khoản thành công/i)).toBeInTheDocument()
  })

  it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
    let resolve
    authApi.confirmRegister.mockImplementation(() => new Promise((r) => (resolve = r)))
    renderPage()

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())
    expect(screen.getByRole('button', { name: /đang xác nhận/i })).toBeDisabled()
    await userEvent.type(codeInput(), '{Enter}')

    expect(authApi.confirmRegister).toHaveBeenCalledTimes(1)
    await act(async () => resolve({ userId: 1 }))
  })

  it('submit_WrongCode400_ShowsVietnameseErrorClearsInputAndReenablesButton', async () => {
    authApi.confirmRegister.mockRejectedValue(apiError(400))
    renderPage()

    await userEvent.type(codeInput(), '123456')
    await userEvent.click(confirmButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(/không đúng hoặc đã hết hạn/i)
    expect(codeInput()).toHaveValue('')
    expect(confirmButton()).toBeEnabled()
  })

  it('submit_NetworkFailure_ShowsConnectionMessage', async () => {
    authApi.confirmRegister.mockRejectedValue(Object.assign(new Error('x'), { status: null }))
    renderPage()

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

    it('resendButton_Click_ResubmitsFormShowsNoticeAndUsesNewChallengeId', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.requestRegister.mockResolvedValue({ ...challenge, challengeId: 'd'.repeat(32) })
      authApi.confirmRegister.mockResolvedValue({ userId: 1 })
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(authApi.requestRegister).toHaveBeenCalledWith(form)
      expect(await screen.findByText(/đã gửi lại mã/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /gửi lại mã sau 60s/i })).toBeDisabled()

      await userEvent.type(codeInput(), '123456')
      await userEvent.click(confirmButton())
      expect(authApi.confirmRegister).toHaveBeenCalledWith('d'.repeat(32), '123456')
    })

    it('resendButton_Status429_ShowsWaitMessage', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      authApi.requestRegister.mockRejectedValue(apiError(429))
      renderPage()
      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      await userEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/đợi khoảng 1 phút/i)
    })
  })
})
