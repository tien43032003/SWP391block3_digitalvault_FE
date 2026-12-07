import { useContext, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, ClipboardList, CreditCard, FolderLock, History, LogOut, Receipt, Settings, ShieldCheck, UserCog, Users, Vault } from 'lucide-react'
import * as workspaceApi from '../../api/workspaceApi'
import { AuthContext } from '../../contexts/authContextValue'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { workspacesForRoles } from '../../utils/roleRoutes'
import '../landing/landing.css'
import '../auth/auth.css'
import './owner.css'
import '../../components/workspace/workspace.css'
import './ownerLayout.css'

// Mục không có đường dẫn là chức năng chưa có trang: vẫn hiện theo thiết kế nhưng vô hiệu hoá
const GROUPS = [
  [
    'KHO TÀI SẢN SỐ',
    [
      ['Két số', Vault, '/owner/vaults'],
      ['Danh mục tài sản số', FolderLock, '/owner/assets'],
      ['Người thụ hưởng', Users, '/owner/beneficiaries'],
      ['Người thi hành (Executor)', UserCog, null],
      ['Hồ sơ bàn giao', ClipboardList, '/owner/handovers'],
      ['Gói dịch vụ', CreditCard, '/owner/plans'],
      ['Giao dịch', Receipt, '/owner/transactions'],
    ],
  ],
  [
    'GIÁM SÁT & BẢO MẬT',
    [
      ['Thông báo', Bell, '/owner/notifications'],
      ['Điểm danh sự sống', Activity, '/owner/proof-of-life'],
      ['Nhật ký hoạt động', History, '/owner/activity-log'],
      ['Cài đặt bảo mật', Settings, '/owner/security'],
    ],
  ],
]

// Số chưa đọc trong 100 thông báo mới nhất (BE chưa có API đếm). Tải lại khi đổi trang; lỗi thì không hiện huy hiệu
function useUnreadCount() {
  const { pathname } = useLocation()
  const [count, setCount] = useState(0)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => workspaceApi.get('/notifications', { page: 1, pageSize: 100 }))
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

// Khung khu vực Chủ sở hữu: thanh bên cao hết màn hình, trang con bên phải.
// Khu này không dùng header/footer của trang giới thiệu nên tự cấp .lv-page (biến màu) và <main>
function OwnerArea() {
  const layoutContext = useLayoutContext()
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const unread = useUnreadCount()
  const workspaces = workspacesForRoles(auth?.user?.roles)
  const name = auth?.user?.fullName || auth?.user?.email || ''

  // Phiên cục bộ luôn bị xoá kể cả khi BE lỗi nên lúc nào cũng đưa về trang đăng nhập
  const handleLogout = async () => {
    try {
      await auth.logout()
    } catch {
      // Bỏ qua
    }
    navigate('/login')
  }

  return (
    <div className="lv-page lv-owner">
      <aside className="lv-side">
        <div className="lv-side-head">
          <Link className="lv-side-brand" to="/">
            <span className="lv-side-mark" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            LegacyVault
          </Link>
          <span className="lv-side-portal">VAULT OWNER PORTAL</span>
        </div>

        <nav className="lv-side-nav" aria-label="Khu vực Chủ sở hữu">
          {GROUPS.map(([title, items]) => (
            <div key={title} className="lv-side-group">
              <p>{title}</p>
              {items.map(([label, Icon, to]) =>
                to ? (
                  <NavLink key={label} to={to} className="lv-side-item" aria-label={label}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                    {to === '/owner/notifications' && unread > 0 && (
                      <b className="lv-side-count" aria-label={`${unread} thông báo chưa đọc`}>
                        {unread > 99 ? '99+' : unread}
                      </b>
                    )}
                  </NavLink>
                ) : (
                  <button key={label} type="button" className="lv-side-item" disabled>
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                    <small>Sắp có</small>
                  </button>
                ),
              )}
            </div>
          ))}
        </nav>

        <div className="lv-side-foot">
          <div className="lv-side-card">
            <p>
              <ShieldCheck size={14} aria-hidden="true" /> Mã hoá tài liệu
            </p>
            <small>Giấy tờ được mã hoá AES-256-GCM trước khi lưu trữ.</small>
          </div>

          {/* Người có nhiều vai trò chuyển khu vực tại đây */}
          {workspaces.length > 1 && (
            <nav className="lv-side-card lv-side-roles" aria-label="Chuyển khu vực">
              <p aria-hidden="true">Chuyển cổng</p>
              {workspaces.map(([role, to, title]) => (
                <NavLink key={role} to={to}>
                  {title}
                </NavLink>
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

      <main id="main" className="lv-app lv-owner-main">
        <Outlet context={layoutContext} />
      </main>
    </div>
  )
}

export default OwnerArea
