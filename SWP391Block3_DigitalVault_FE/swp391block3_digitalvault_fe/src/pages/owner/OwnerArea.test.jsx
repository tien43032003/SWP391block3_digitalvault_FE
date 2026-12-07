import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import * as workspaceApi from '../../api/workspaceApi'
import { AuthContext } from '../../contexts/authContextValue'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import OwnerArea from './OwnerArea'

vi.mock('../../api/workspaceApi', () => ({ get: vi.fn().mockResolvedValue({ items: [] }) }))

function Child() {
  const { motionOff } = useLayoutContext()
  return <p>Nội dung con motion-off:{String(motionOff)}</p>
}

function renderArea(path = '/owner/assets', { roles = ['Owner'], logout = vi.fn() } = {}) {
  render(
    <AuthContext.Provider value={{ user: { fullName: 'Nguyễn An', email: 'an@example.com', roles }, logout }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Outlet context={{ motionOff: true }} />}>
            <Route element={<OwnerArea />}>
              <Route path="/owner/assets" element={<Child />} />
              <Route path="/owner/khac" element={<p>Trang khác</p>} />
            </Route>
          </Route>
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return { logout }
}

const menu = () => screen.getByRole('navigation', { name: /khu vực chủ sở hữu/i })

describe('OwnerArea', () => {
  it('render_Always_ShowsBrandAndPortalName', () => {
    renderArea()

    expect(screen.getByRole('link', { name: /legacyvault/i })).toHaveAttribute('href', '/')
    expect(screen.getByText('VAULT OWNER PORTAL')).toBeInTheDocument()
  })

  it('render_Always_ShowsTwoMenuGroups', () => {
    renderArea()

    expect(within(menu()).getByText('KHO TÀI SẢN SỐ')).toBeInTheDocument()
    expect(within(menu()).getByText('GIÁM SÁT & BẢO MẬT')).toBeInTheDocument()
  })

  it('render_Always_ListsEveryOwnerFeatureAsLink', () => {
    renderArea()

    const links = {
      'Két số': '/owner/vaults',
      'Danh mục tài sản số': '/owner/assets',
      'Người thụ hưởng': '/owner/beneficiaries',
      'Hồ sơ bàn giao': '/owner/handovers',
      'Gói dịch vụ': '/owner/plans',
      'Giao dịch': '/owner/transactions',
      'Thông báo': '/owner/notifications',
      'Điểm danh sự sống': '/owner/proof-of-life',
      'Nhật ký hoạt động': '/owner/activity-log',
      'Cài đặt bảo mật': '/owner/security',
    }
    for (const [name, href] of Object.entries(links)) {
      expect(within(menu()).getByRole('link', { name })).toHaveAttribute('href', href)
    }
  })

  it('render_Always_ShowsExecutorItemDisabledAsComingSoon', () => {
    renderArea()

    expect(within(menu()).getByRole('button', { name: /người thi hành.*sắp có/i })).toBeDisabled()
  })

  it('render_OnAssetsPage_MarksOnlyThatLinkAsCurrent', () => {
    renderArea('/owner/assets')

    expect(within(menu()).getByRole('link', { name: 'Danh mục tài sản số' })).toHaveAttribute('aria-current', 'page')
    expect(within(menu()).getByRole('link', { name: 'Két số' })).not.toHaveAttribute('aria-current')
  })

  it('render_UnreadNotifications_ShowsUnreadCountBadge', async () => {
    workspaceApi.get.mockResolvedValueOnce({ items: [{ isRead: false }, { isRead: true }, { isRead: false }] })
    renderArea()

    expect(await screen.findByLabelText('2 thông báo chưa đọc')).toHaveTextContent('2')
    expect(workspaceApi.get).toHaveBeenCalledWith('/notifications', { page: 1, pageSize: 100 })
  })

  it('render_NotificationRequestFails_ShowsNoBadge', async () => {
    workspaceApi.get.mockRejectedValueOnce(new Error('network'))
    renderArea()

    await Promise.resolve()
    expect(screen.queryByLabelText(/thông báo chưa đọc/)).not.toBeInTheDocument()
  })

  it('render_Always_ShowsSecurityNoteAndSignedInUser', () => {
    renderArea()

    expect(screen.getByText(/AES-256-GCM/)).toBeInTheDocument()
    expect(screen.getByText('Nguyễn An')).toBeInTheDocument()
    expect(screen.getByText('an@example.com')).toBeInTheDocument()
  })

  it('logout_Clicked_LogsOutAndGoesToLogin', async () => {
    const { logout } = renderArea()

    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }))

    expect(logout).toHaveBeenCalled()
    expect(await screen.findByText('Trang đăng nhập')).toBeInTheDocument()
  })

  it('render_SingleRole_HidesPortalSwitcher', () => {
    renderArea()

    expect(screen.queryByRole('navigation', { name: 'Chuyển khu vực' })).not.toBeInTheDocument()
  })

  it('render_SeveralRoles_ShowsPortalSwitcher', () => {
    renderArea('/owner/assets', { roles: ['Owner', 'Executor'] })

    const switcher = screen.getByRole('navigation', { name: 'Chuyển khu vực' })
    expect(within(switcher).getByRole('link', { name: 'Người thi hành' })).toHaveAttribute('href', '/executor/handovers')
  })

  it('render_Always_ShowsChildRouteInMainAndForwardsLayoutContext', () => {
    renderArea()

    expect(within(screen.getByRole('main')).getByText('Nội dung con motion-off:true')).toBeInTheDocument()
  })
})
