import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import { AuthContext } from '../contexts/authContextValue'

// Trang đăng nhập giả: hiển thị đường dẫn người dùng muốn vào trước khi bị chuyển hướng
function LoginStub() {
  const location = useLocation()
  return <p>Trang đăng nhập (from: {location.state?.from?.pathname ?? 'none'})</p>
}

function renderRoute({ auth, allowedRoles, path = '/secret' }) {
  const value = { user: null, isLoading: false, isAuthenticated: false, ...auth }
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginStub />} />
          <Route path="/403" element={<p>Không có quyền</p>} />
          <Route
            path="/secret"
            element={
              <ProtectedRoute allowedRoles={allowedRoles}>
                <p>Nội dung bí mật</p>
              </ProtectedRoute>
            }
          />
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/nested" element={<p>Nội dung lồng nhau</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const executor = { user: { userId: 1, roles: ['Executor'] }, isAuthenticated: true }

describe('ProtectedRoute', () => {
  it('render_StillLoading_ShowsLoadingAndHidesContent', () => {
    renderRoute({ auth: { isLoading: true } })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument()
    expect(screen.queryByText(/Trang đăng nhập/)).not.toBeInTheDocument()
  })

  it('render_NotAuthenticated_RedirectsToLogin', () => {
    renderRoute({ auth: {} })

    expect(screen.getByText(/Trang đăng nhập/)).toBeInTheDocument()
    expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument()
  })

  it('render_NotAuthenticated_RemembersRequestedPathInState', () => {
    renderRoute({ auth: {} })

    expect(screen.getByText('Trang đăng nhập (from: /secret)')).toBeInTheDocument()
  })

  it('render_AuthenticatedWithoutRoleRestriction_ShowsContent', () => {
    renderRoute({ auth: executor })

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument()
  })

  it('render_UserHasAllowedRole_ShowsContent', () => {
    renderRoute({ auth: executor, allowedRoles: ['Executor'] })

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument()
  })

  it('render_UserHasOneOfSeveralAllowedRoles_ShowsContent', () => {
    renderRoute({ auth: executor, allowedRoles: ['Verifier', 'Executor'] })

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument()
  })

  it('render_UserLacksAllowedRole_RedirectsTo403', () => {
    renderRoute({ auth: executor, allowedRoles: ['Verifier'] })

    expect(screen.getByText('Không có quyền')).toBeInTheDocument()
    expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument()
  })

  it('render_UsedAsLayoutRoute_RendersNestedRouteViaOutlet', () => {
    renderRoute({ auth: executor, path: '/nested' })

    expect(screen.getByText('Nội dung lồng nhau')).toBeInTheDocument()
  })

  it('render_UsedAsLayoutRouteWhenNotAuthenticated_RedirectsToLogin', () => {
    renderRoute({ auth: {}, path: '/nested' })

    expect(screen.getByText('Trang đăng nhập (from: /nested)')).toBeInTheDocument()
  })
})
