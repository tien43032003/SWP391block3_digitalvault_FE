import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { homeForRoles } from '../../utils/roleRoutes'
import './errors.css'

// Trang 403: người dùng đã đăng nhập nhưng vai trò không được vào trang đó.
// Không nêu vai trò nào được phép để khỏi lộ cấu trúc phân quyền. Header, footer và <main> do PublicLayout cấp
function ForbiddenPage() {
  const { isAuthenticated, user } = useAuth()
  const ownHome = isAuthenticated ? homeForRoles(user?.roles) : null

  return (
    <div className="lv-wrap lv-error">
      <p className="lv-kicker">Lỗi 403</p>
      <h1>Bạn không có quyền truy cập trang này.</h1>
      <p className="lv-error-text">
        Tài khoản của bạn không được phép xem nội dung này. Nếu bạn nghĩ đây là nhầm lẫn, hãy liên hệ người quản lý
        hồ sơ hoặc nhóm hỗ trợ.
      </p>
      <div className="lv-error-actions">
        {!isAuthenticated && (
          <Link className="lv-btn lv-gold" to="/login">
            Đăng nhập
          </Link>
        )}
        {ownHome && ownHome !== '/' && (
          <Link className="lv-btn lv-gold" to={ownHome}>
            Về trang của tôi
          </Link>
        )}
        <Link className="lv-btn lv-ghost" to="/">
          Về trang chủ
        </Link>
      </div>
    </div>
  )
}

export default ForbiddenPage
