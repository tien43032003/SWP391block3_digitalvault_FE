import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// Bảo vệ route: chưa đăng nhập thì về /login, sai vai trò thì sang /403.
// Dùng bọc trực tiếp (có children) hoặc làm layout route (render Outlet cho route con).
// allowedRoles bỏ trống nghĩa là chỉ cần đăng nhập.
function ProtectedRoute({ allowedRoles, children }) {
  const { user, isLoading, isAuthenticated } = useAuth()
  const location = useLocation()

  // Đang khôi phục phiên: chưa biết đã đăng nhập hay chưa nên không chuyển hướng vội
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    // Nhớ đường dẫn đang muốn vào để quay lại sau khi đăng nhập
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedRoles?.length && !allowedRoles.some((role) => user.roles?.includes(role))) {
    return <Navigate to="/403" replace />
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
