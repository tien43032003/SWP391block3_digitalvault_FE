import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthContext } from '../../contexts/authContextValue'
import SiteHeader from './SiteHeader'

function LocationProbe() {
  return <p data-testid="path">{useLocation().pathname}</p>
}

function renderHeader(auth) {
  const value = { user: null, isLoading: false, isAuthenticated: false, logout: vi.fn().mockResolvedValue(undefined), ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="*"
            element={
              <>
                <SiteHeader />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const owner = { isAuthenticated: true, user: { userId: 2, fullName: 'Chu So Huu', roles: ['Owner'] } }
const header = () => screen.getByRole('banner')

describe('SiteHeader khi đã đăng nhập', () => {
  it('render_Authenticated_ShowsUserNameAndLogoutInsteadOfLoginAndRegister', () => {
    renderHeader(owner)

    expect(within(header()).getByText('Chu So Huu')).toBeInTheDocument()
    expect(within(header()).getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument()
    expect(within(header()).queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument()
    expect(within(header()).queryByRole('link', { name: 'Tạo két số' })).not.toBeInTheDocument()
  })

  it('render_AuthenticatedOwner_OffersLinkToOwnWorkspace', () => {
    renderHeader(owner)

    expect(within(header()).getByRole('link', { name: 'Trang của tôi' })).toHaveAttribute('href', '/owner/vaults')
  })

  it('render_AuthenticatedWithoutRoleHome_HidesWorkspaceLinkButKeepsLogout', () => {
    renderHeader({ isAuthenticated: true, user: { userId: 3, fullName: 'Khach', roles: ['User'] } })

    expect(within(header()).queryByRole('link', { name: 'Trang của tôi' })).not.toBeInTheDocument()
    expect(within(header()).getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument()
  })

  it('logoutButton_Click_CallsLogoutThenGoesToLoginPage', async () => {
    const auth = renderHeader(owner)

    await userEvent.click(within(header()).getByRole('button', { name: 'Đăng xuất' }))

    expect(auth.logout).toHaveBeenCalledTimes(1)
    // Chuyển trang xảy ra sau khi logout() hoàn tất nên phải chờ thay vì kiểm tra ngay
    await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/login'))
  })

  it('logoutButton_LogoutFails_StillGoesToLoginPage', async () => {
    // AuthContext vẫn xoá phiên cục bộ dù BE lỗi, nên người dùng luôn được đưa về trang đăng nhập
    const auth = renderHeader({ ...owner, logout: vi.fn().mockRejectedValue(new Error('x')) })

    await userEvent.click(within(header()).getByRole('button', { name: 'Đăng xuất' }))

    expect(auth.logout).toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/login'))
  })

  it('render_AuthStillLoading_HidesAccountActionsToAvoidFlicker', () => {
    renderHeader({ isLoading: true })

    expect(within(header()).queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument()
    expect(within(header()).queryByRole('button', { name: 'Đăng xuất' })).not.toBeInTheDocument()
  })

  it('render_NotAuthenticated_StillShowsLoginAndRegister', () => {
    renderHeader({})

    expect(within(header()).getByRole('link', { name: 'Đăng nhập' })).toBeInTheDocument()
    expect(within(header()).getByRole('link', { name: 'Tạo két số' })).toBeInTheDocument()
  })
})
