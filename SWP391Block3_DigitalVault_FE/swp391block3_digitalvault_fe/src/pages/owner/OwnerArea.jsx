import { useContext } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { AuthContext } from '../../contexts/authContextValue'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { workspacesForRoles } from '../../utils/roleRoutes'
import '../auth/auth.css'
import './owner.css'
import '../../components/workspace/workspace.css'

const LINKS = [
  ['/owner/vaults', 'Két số'],
  ['/owner/assets', 'Tài sản'],
  ['/owner/beneficiaries', 'Người thụ hưởng'],
  ['/owner/handovers', 'Hồ sơ bàn giao'],
  ['/owner/proof-of-life', 'Xác nhận còn sống'],
  ['/owner/notifications', 'Thông báo'],
  ['/owner/plans', 'Gói dịch vụ'],
  ['/owner/transactions', 'Giao dịch'],
  ['/owner/activity-log', 'Nhật ký'],
  ['/owner/security', 'Bảo mật'],
]

// Khung khu vực Chủ sở hữu: menu chức năng bên trái, trang con bên phải.
// Header, footer và <main> do PublicLayout cấp; context của layout được chuyển tiếp xuống trang con
function OwnerArea() {
  const layoutContext = useLayoutContext()
  const workspaces = workspacesForRoles(useContext(AuthContext)?.user?.roles)

  return (
    <div className="lv-app">
      <div className="lv-wrap lv-shell">
        {/* Người có nhiều vai trò chuyển khu vực tại đây */}
        {workspaces.length > 1 && (
          <nav className="lv-actions lv-work-actions lv-work-roles" aria-label="Chuyển khu vực">
            {workspaces.map(([role, to, title]) => (
              <NavLink className="lv-btn lv-ghost" key={role} to={to}>
                {title}
              </NavLink>
            ))}
          </nav>
        )}
        <nav className="lv-subnav" aria-label="Khu vực Chủ sở hữu">
          {LINKS.map(([to, title]) => (
            <NavLink key={to} to={to}>
              {title}
            </NavLink>
          ))}
        </nav>
        <div className="lv-content">
          <Outlet context={layoutContext} />
        </div>
      </div>
    </div>
  )
}

export default OwnerArea
