import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../../contexts/authContextValue'
import ForbiddenPage from './ForbiddenPage'

function renderPage(auth = {}) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ForbiddenPage', () => {
  it('render_Always_ShowsForbiddenHeadingAndExplanation', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: /không có quyền truy cập/i })).toBeInTheDocument()
    expect(screen.getByText(/tài khoản của bạn không được phép/i)).toBeInTheDocument()
  })

  it('render_Always_ShowsLinkBackToHomePage', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/')
  })

  it('render_NotAuthenticated_OffersLoginLink', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login')
  })

  it('render_AuthenticatedExecutor_OffersLinkToOwnWorkspace', () => {
    renderPage({ isAuthenticated: true, user: { roles: ['Executor'] } })

    expect(screen.getByRole('link', { name: 'Về trang của tôi' })).toHaveAttribute('href', '/executor/handovers')
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument()
  })

  it('render_AuthenticatedWithoutRoleHome_DoesNotDuplicateHomeLink', () => {
    renderPage({ isAuthenticated: true, user: { roles: ['User'] } })

    expect(screen.queryByRole('link', { name: 'Về trang của tôi' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeInTheDocument()
  })

  it('render_Always_DoesNotExposeRolesOrInternalDetails', () => {
    renderPage({ isAuthenticated: true, user: { roles: ['Executor'] } })

    expect(document.body.textContent).not.toMatch(/executor|verifier|beneficiary/i)
  })
})
