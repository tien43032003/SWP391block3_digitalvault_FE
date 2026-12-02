import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { usePreferences } from '../../hooks/usePreferences'
import { homeForRoles, safeRedirectPath } from '../../utils/roleRoutes'
import { loginErrorMessage } from './authErrors'
import { validateLogin } from './authValidation'
import '../landing/landing.css'
import './auth.css'

// Trang đăng nhập bằng email và mật khẩu. Nếu BE yêu cầu xác thực hai bước thì chuyển sang /login/2fa
function LoginPage() {
  const { isLoading, isAuthenticated, user, login } = useAuth()
  const { motionOff } = usePreferences()
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const alertRef = useRef(null)

  // Lỗi từ máy chủ hiện ra thì đưa tiêu điểm tới đó để trình đọc màn hình đọc ngay
  useEffect(() => {
    if (serverError) alertRef.current?.focus()
  }, [serverError])

  const cameFrom = safeRedirectPath(location.state?.from?.pathname)

  if (isLoading) {
    return (
      <main className="lv-page lv-auth lv-auth-loading">
        <div className="lv-spinner" role="status">
          <span className="lv-sr">Đang tải...</span>
        </div>
      </main>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={cameFrom ?? homeForRoles(user?.roles)} replace />
  }

  const handleChange = (field, setter) => (event) => {
    setter(event.target.value)
    setServerError('')
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateLogin({ email, password })
    setFieldErrors(errors)
    setServerError('')
    if (errors.email) return emailRef.current.focus()
    if (errors.password) return passwordRef.current.focus()

    setSubmitting(true)
    try {
      const result = await login(email.trim(), password)
      if (result.type === 'challenge') {
        navigate('/login/2fa', { replace: true, state: { challenge: result.data, from: location.state?.from } })
        return
      }
      navigate(cameFrom ?? homeForRoles(result.data.roles), { replace: true })
    } catch (error) {
      setServerError(loginErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <main className="lv-page lv-auth">
      <div className="lv-auth-grid">
        <section className="lv-auth-aside">
          <Link className="lv-logo" to="/">
            <i aria-hidden="true" />
            LegacyVault
          </Link>
          <div className="lv-auth-copy">
            <p className="lv-kicker">Đăng nhập</p>
            <h1>Chào mừng bạn quay lại.</h1>
            <p>Tiếp tục theo dõi và xử lý hồ sơ bàn giao di sản số của bạn.</p>
          </div>
          <svg className="lv-auth-rings" viewBox="0 0 400 400" fill="none" stroke="#E2C29A" aria-hidden="true">
            <g strokeWidth=".6">
              <circle cx="200" cy="200" r="60" />
              <circle cx="200" cy="200" r="100" />
              <circle cx="200" cy="200" r="140" strokeDasharray="2 8" />
              <circle cx="200" cy="200" r="180" />
            </g>
          </svg>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className="lv-alert" role="alert" tabIndex={-1} ref={alertRef}>
                {serverError}
              </div>
            )}

            <div className="lv-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                ref={emailRef}
                name="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                maxLength={150}
                autoFocus
                value={email}
                onChange={handleChange('email', setEmail)}
                readOnly={submitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="lv-field-error">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="lv-field">
              <label htmlFor="login-password">Mật khẩu</label>
              <div className="lv-input-wrap">
                <input
                  id="login-password"
                  ref={passwordRef}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={1024}
                  value={password}
                  onChange={handleChange('password', setPassword)}
                  readOnly={submitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  className="lv-eye"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((shown) => !shown)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="login-password-error" className="lv-field-error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="lv-auth-row">
              <Link to="/forgot-password">Quên mật khẩu?</Link>
            </div>

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

            <p className="lv-auth-foot">
              Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </main>
  )
}

export default LoginPage
