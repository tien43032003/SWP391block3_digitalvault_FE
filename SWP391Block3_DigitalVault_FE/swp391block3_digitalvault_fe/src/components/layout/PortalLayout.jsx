import { useContext, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { LogOut, ShieldCheck } from 'lucide-react'
import { get } from '../../api/workspaceApi'
import { AuthContext } from '../../contexts/authContextValue'
import { usePreferences } from '../../hooks/usePreferences'
import SigningGate from '../SigningGate'
import { workspacesForRoles } from '../../utils/roleRoutes'
import '../../pages/landing/landing.css'
import '../../pages/auth/auth.css'
import '../../pages/owner/owner.css'
import '../workspace/workspace.css'
import './portalLayout.css'

// Số chưa đọc trong 100 thông báo mới nhất (BE chưa có API đếm). Tải lại khi đổi trang; lỗi thì không hiện huy hiệu
function useUnreadCount() {
  const { pathname } = useLocation()
  const [count, setCount] = useState(0)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => get('/notifications', { page: 1, pageSize: 100 }))
      .then((data) => {
        if (active) setCount((data?.items ?? []).filter((item) => !item.isRead).length)
      })
      .catch(() => {
        if (active) setCount(0)
      })
    return () => {
      active = false
    }
  }, [pathname])

  return count
}

export default function PortalLayout({ role, label, portalName, groups, requireSigning = false }) {
  const parentContext = useOutletContext()
  const { motionOff } = usePreferences()
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const unread = useUnreadCount()
  const workspaces = workspacesForRoles(auth?.user?.roles)
  const name = auth?.user?.fullName || auth?.user?.email || ''

  // Phiên cục bộ luôn bị xoá kể cả khi BE lỗi nên lúc nào cũng đưa về trang đăng nhập
  const handleLogout = async () => {
    try {
      await auth?.logout()
    } catch {
      // Bỏ qua
    }
    navigate('/login')
  }

  const outlet = <Outlet context={parentContext ?? { motionOff }} />

  return (
    <div className={role === 'Owner' ? 'lv-page lv-portal lv-owner' : 'lv-page lv-portal'}>
      <a className="lv-skip" href="#main">Bỏ qua điều hướng</a>
      <aside className="lv-side">
        <div className="lv-side-head">
          <Link className="lv-side-brand" to="/">
            <span className="lv-side-mark" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            DigitalVault
          </Link>
          <span className="lv-side-portal">{portalName}</span>
        </div>

        <nav className="lv-side-nav" aria-label={'Khu vực ' + label}>
          {groups.map(([groupTitle, items]) => (
            <div key={groupTitle} className="lv-side-group">
              <p>{groupTitle}</p>
              {items.map(([itemLabel, Icon, to]) => (
                <NavLink key={to} to={to} className="lv-side-item" aria-label={itemLabel}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{itemLabel}</span>
                  {to.endsWith('/notifications') && unread > 0 && (
                    <b className="lv-side-count" aria-label={`${unread} thông báo chưa đọc`}>
                      {unread > 99 ? '99+' : unread}
                    </b>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="lv-side-foot">
          {role === 'Owner' && (
            <div className="lv-side-card">
              <p>
                <ShieldCheck size={14} aria-hidden="true" /> Mã hoá tài liệu
              </p>
              <small>Giấy tờ được mã hoá AES-256-GCM trước khi lưu trữ.</small>
            </div>
          )}

          {/* Người có nhiều vai trò chuyển khu vực tại đây */}
          {workspaces.length > 1 && (
            <nav className="lv-side-card lv-side-roles" aria-label="Chuyển khu vực">
              <p aria-hidden="true">Chuyển cổng</p>
              {workspaces.map(([workspaceRole, to, title]) => (
                <Link key={workspaceRole} to={to} aria-current={workspaceRole === role ? 'location' : undefined}>
                  {title}
                </Link>
              ))}
            </nav>
          )}

          <div className="lv-side-user">
            <span className="lv-side-avatar" aria-hidden="true">
              {name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <b>{auth?.user?.fullName}</b>
              <small>{auth?.user?.email}</small>
            </div>
            <button type="button" aria-label="Đăng xuất" title="Đăng xuất" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <main id="main" className="lv-app lv-portal-main" tabIndex={-1}>
        {requireSigning ? <SigningGate>{outlet}</SigningGate> : outlet}
      </main>
    </div>
  )
}
