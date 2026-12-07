import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { AuthContext } from './contexts/authContextValue'

// Trang Owner gọi API nên thay bằng bản giả
vi.mock('./api/ownerApi', () => ({
  listVaults: vi.fn().mockResolvedValue({ page: 1, pageSize: 20, items: [] }),
  getVault: vi.fn().mockResolvedValue({ vaultId: 3, name: 'Két gia đình', description: null, status: 'Active' }),
  listBeneficiaries: vi.fn().mockResolvedValue({ page: 1, pageSize: 20, items: [] }),
  listAssets: vi.fn().mockResolvedValue({ page: 1, pageSize: 20, items: [] }),
}))

// Phần giấy tờ và người thi hành gọi API riêng
vi.mock('./api/workspaceApi', async (importOriginal) => ({
  ...(await importOriginal()),
  get: async () => ({ items: [] }),
  getOptional: async () => null,
  post: vi.fn(),
}))

describe('App Owner area', () => {
  const renderAt = (path, auth) =>
    render(
      <AuthContext.Provider value={{ user: null, isLoading: false, isAuthenticated: false, ...auth }}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

  it('render_OwnerVaultsPathNotLoggedIn_RedirectsToLogin', () => {
    renderAt('/owner/vaults')

    expect(screen.getByRole('heading', { level: 1, name: /chào mừng bạn quay lại/i })).toBeInTheDocument()
  })

  it('render_OwnerVaultsPathAsOwner_ShowsVaultsPageInsideOwnerAreaWithoutPublicLayout', async () => {
    renderAt('/owner/vaults', { isAuthenticated: true, user: { fullName: 'An', roles: ['Owner'] } })

    expect(await screen.findByRole('heading', { level: 1, name: /két số của bạn/i })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /khu vực chủ sở hữu/i })).toBeInTheDocument()
    // Khu Owner có khung riêng, không dùng header và footer của trang giới thiệu
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('render_OwnerAssetsPathAsOwner_ShowsAssetsPageInsideOwnerArea', async () => {
    renderAt('/owner/assets', { isAuthenticated: true, user: { fullName: 'An', roles: ['Owner'] } })

    expect(await screen.findByRole('heading', { level: 1, name: /tài sản của bạn/i })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /khu vực chủ sở hữu/i })).toBeInTheDocument()
  })

  it('render_OwnerAssetsPathAsExecutor_RedirectsToForbiddenPage', () => {
    renderAt('/owner/assets', { isAuthenticated: true, user: { fullName: 'B', roles: ['Executor'] } })

    expect(screen.getByRole('heading', { level: 1, name: /không có quyền truy cập/i })).toBeInTheDocument()
  })

  it('render_OwnerVaultDetailPathAsOwner_ShowsVaultDetailPage', async () => {
    renderAt('/owner/vaults/3', { isAuthenticated: true, user: { fullName: 'An', roles: ['Owner'] } })

    expect(await screen.findByRole('heading', { level: 2, name: 'Két gia đình' })).toBeInTheDocument()
  })

  it('render_OwnerBeneficiariesPathAsOwner_ShowsBeneficiariesPage', async () => {
    renderAt('/owner/beneficiaries', { isAuthenticated: true, user: { fullName: 'An', roles: ['Owner'] } })

    expect(await screen.findByRole('heading', { level: 1, name: /người thụ hưởng của bạn/i })).toBeInTheDocument()
  })

  it('render_OwnerVaultsPathAsExecutor_RedirectsToForbiddenPage', () => {
    renderAt('/owner/vaults', { isAuthenticated: true, user: { fullName: 'B', roles: ['Executor'] } })

    expect(screen.getByRole('heading', { level: 1, name: /không có quyền truy cập/i })).toBeInTheDocument()
  })
})

describe('App', () => {
  it('render_RootPath_ShowsLandingPageWithBrandName', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /lưu giữ hôm nay/i })).toBeInTheDocument()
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
