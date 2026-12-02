import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import { useAuth } from '../../hooks/useAuth'
import { homeForRoles } from '../../utils/roleRoutes'
import { googleErrorMessage } from './authErrors'
import './auth.css'

// Trang BE chuyển về sau khi Google xác thực xong (/auth/google/callback). Tự đi tiếp theo trạng thái BE trả:
// cần OTP email (tài khoản mới) -> /auth/google/otp; tài khoản đã có -> hoàn tất đăng nhập, hoặc qua 2FA nếu bật.
// Header, footer và thẻ <main> do PublicLayout cấp
function GoogleCallbackPage() {
  const { isLoading, isAuthenticated, user, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  // BE chỉ cho dùng mỗi challenge một lần, mà StrictMode ở dev chạy effect hai lần nên phải chặn gọi lặp
  const started = useRef(false)

  useEffect(() => {
    if (isLoading || isAuthenticated || started.current) return
    started.current = true

    const run = async () => {
      try {
        const state = await authApi.getGoogleChallenge()
        if (state.requiresOtp) {
          navigate('/auth/google/otp', {
            replace: true,
            state: { challenge: { challengeId: state.challengeId, expiresAt: state.expiresAt } },
          })
          return
        }
        const result = await loginWithGoogle(state.challengeId)
        if (result.type === 'challenge') {
          navigate('/login/2fa', { replace: true, state: { challenge: result.data } })
          return
        }
        navigate(homeForRoles(result.data.roles), { replace: true })
      } catch (err) {
        setError(googleErrorMessage(err))
      }
    }
    run()
  }, [isLoading, isAuthenticated, loginWithGoogle, navigate])

  if (isAuthenticated) {
    return <Navigate to={homeForRoles(user?.roles)} replace />
  }

  return (
    <div className="lv-auth lv-auth-loading">
      {error ? (
        <div className="lv-auth-message">
          <div className="lv-alert" role="alert">
            {error}
          </div>
          <Link className="lv-btn lv-gold" to="/login">
            Quay lại đăng nhập
          </Link>
        </div>
      ) : (
        <div className="lv-auth-message" role="status">
          <div className="lv-spinner" aria-hidden="true" />
          <p>Đang hoàn tất đăng nhập Google...</p>
        </div>
      )}
    </div>
  )
}

export default GoogleCallbackPage
