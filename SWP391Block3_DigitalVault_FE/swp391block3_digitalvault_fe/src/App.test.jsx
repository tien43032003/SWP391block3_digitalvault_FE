import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { AuthContext } from './contexts/authContextValue'

// Cảnh 3D cần WebGL nên thay bằng bản giả trong test
vi.mock('./pages/landing/VaultCanvas', () => ({
  default: () => <div data-testid="vault-canvas" />,
}))

describe('App', () => {
  it('render_RootPath_ShowsLandingPageWithBrandName', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /di sản số của bạn/i })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /legacyvault/i }).length).toBeGreaterThan(0)
  })

  it('render_LoginPath_ShowsLoginPage', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false, login: vi.fn() }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/login']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /chào mừng bạn quay lại/i })).toBeInTheDocument()
  })

  it('render_LoginPath_ShowsSharedHeaderAndFooterAroundThePage', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false, login: vi.fn() }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/login']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_UnknownPath_ShowsSharedHeaderAndFooter', () => {
    render(
      <MemoryRouter initialEntries={['/khong-ton-tai']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_RegisterPath_ShowsRegisterPageInsideSharedLayout', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/register']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /tạo tài khoản legacyvault/i })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_RegisterVerifyPathWithoutState_RedirectsToRegister', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/register/verify']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /tạo tài khoản legacyvault/i })).toBeInTheDocument()
  })

  it('render_ForgotPasswordPath_ShowsForgotPageInsideSharedLayout', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/forgot-password']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /quên mật khẩu/i })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_ForgotPasswordResetPathWithoutState_RedirectsToForgotPassword', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/forgot-password/reset']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /quên mật khẩu/i })).toBeInTheDocument()
  })

  it('render_GoogleOtpPathWithoutState_RedirectsToLogin', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false, login: vi.fn() }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/auth/google/otp']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /chào mừng bạn quay lại/i })).toBeInTheDocument()
  })

  it('render_GoogleCallbackPath_ShowsProcessingMessageInsideSharedLayout', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false, loginWithGoogle: vi.fn() }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/auth/google/callback']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent(/đang hoàn tất đăng nhập google/i)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_ForbiddenPath_ShowsForbiddenPageInsideSharedLayout', () => {
    const auth = { user: null, isLoading: false, isAuthenticated: false }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/403']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /không có quyền truy cập/i })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_UnknownPath_ShowsNotFoundMessage', () => {
    render(
      <MemoryRouter initialEntries={['/khong-ton-tai']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText(/không tìm thấy trang/i)).toBeInTheDocument()
  })
})
