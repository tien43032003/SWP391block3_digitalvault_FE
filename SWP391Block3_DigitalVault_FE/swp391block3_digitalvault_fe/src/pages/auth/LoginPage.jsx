import { useEffect, useRef, useState } from 'react'
import { Archive, Eye, EyeOff, ScrollText, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import GoogleButton from '../../components/GoogleButton'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles, safeRedirectPath } from '../../utils/roleRoutes'
import { loginErrorMessage } from './authErrors'
import { validateLogin } from './authValidation'
import './auth.css'

// Ba điểm giá trị hiện bên cạnh form. Chỉ nêu những gì hệ thống thật sự có, không hứa mã hoá hay số liệu
const HIGHLIGHTS = [
  { Icon: Archive, title: 'Lưu trữ có tổ chức', text: 'Gom danh sách tài sản số và hướng dẫn bàn giao vào một hồ sơ.' },
  { Icon: ShieldCheck, title: 'Xác minh pháp lý', text: 'Bàn giao chỉ diễn ra sau khi người xác minh duyệt yêu cầu.' },
  { Icon: ScrollText, title: 'Nhật ký minh bạch', text: 'Mỗi thao tác quan trọng đều được ghi lại để đối chiếu.' },
]

// Hình két trang trí làm nền: các vòng tròn, chấu và chốt, chỉ là nét mảnh mờ
function VaultBackdrop() {
  const bolts = Array.from({ length: 12 }, (_, index) => index * 30)
  return (
    <svg className="lv-auth-vault" viewBox="0 0 400 400" fill="none" stroke="#E2C29A" aria-hidden="true">
      <g strokeWidth=".7">
        <circle cx="200" cy="200" r="190" />
        <circle cx="200" cy="200" r="150" strokeDasharray="2 8" />
        <circle cx="200" cy="200" r="110" />
        <circle cx="200" cy="200" r="32" />
        {bolts.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 200 200)`}>
            <line x1="200" y1="168" x2="200" y2="90" />
            <circle cx="200" cy="24" r="5" />
          </g>
        ))}
      </g>
    </svg>
  )
}

// Trang đăng nhập bằng email và mật khẩu. Nếu BE yêu cầu xác thực hai bước thì chuyển sang /login/2fa.
// Header, footer và thẻ <main> do PublicLayout cấp
function LoginPage() {
  const { isLoading, isAuthenticated, user, login } = useAuth()
  const { motionOff } = useLayoutContext()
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
      <div className="lv-auth lv-auth-loading">
        <div className="lv-spinner" role="status">
          <span className="lv-sr">Đang tải...</span>
        </div>
      </div>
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
    <div className="lv-auth">
      <VaultBackdrop />
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="login-title">
          <p className="lv-kicker">Đăng nhập</p>
          <h1 id="login-title">Chào mừng bạn quay lại.</h1>
          <p className="lv-auth-lead">Tiếp tục theo dõi và xử lý hồ sơ bàn giao di sản số của bạn.</p>
          <ul className="lv-auth-points" aria-label="Điểm nổi bật của LegacyVault">
            {HIGHLIGHTS.map(({ Icon, title, text }) => (
              <li key={title}>
                <span className="lv-auth-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Đăng nhập tài khoản</h2>

            {location.state?.notice && (
              <p className="lv-notice" role="status">
                {location.state.notice}
              </p>
            )}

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

            <p className="lv-or">
              <span>hoặc</span>
            </p>
            <GoogleButton />

            <p className="lv-auth-foot">
              Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
