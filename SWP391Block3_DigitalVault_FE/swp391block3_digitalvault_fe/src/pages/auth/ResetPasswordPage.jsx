import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useCooldown } from '../../hooks/useCooldown'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles } from '../../utils/roleRoutes'
import { forgotErrorMessage, resetErrorMessage } from './authErrors'
import { validateReset } from './authValidation'
import './auth.css'

// BE chỉ cho yêu cầu mã mới sau 60 giây kể từ lần gửi trước
const RESEND_COOLDOWN_SECONDS = 60
const SUCCESS_NOTICE = 'Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.'

// Quên mật khẩu bước 2: nhập mã OTP và mật khẩu mới cùng lúc (BE nhận cả hai trong một lần gọi reset-password).
// Email do bước 1 mang sang qua location.state; mật khẩu không bao giờ đi qua state.
// Header, footer và thẻ <main> do PublicLayout cấp
function ResetPasswordPage() {
  const { isLoading, isAuthenticated, user } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()
  const navigate = useNavigate()

  const email = location.state?.email ?? null
  const [values, setValues] = useState({ code: '', newPassword: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const { remaining, restart } = useCooldown(RESEND_COOLDOWN_SECONDS)

  const codeRef = useRef(null)
  const newPasswordRef = useRef(null)
  const confirmPasswordRef = useRef(null)
  const alertRef = useRef(null)

  // Lỗi từ máy chủ hiện ra thì đưa tiêu điểm tới đó để trình đọc màn hình đọc ngay
  useEffect(() => {
    if (serverError) alertRef.current?.focus()
  }, [serverError])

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
    return <Navigate to={homeForRoles(user?.roles)} replace />
  }

  // Vào thẳng hoặc tải lại trang thì không còn email: quay về bước 1
  if (!email) {
    return <Navigate to="/forgot-password" replace />
  }

  const handleChange = (field) => (event) => {
    // Mã OTP chỉ giữ chữ số, tối đa 6 ký tự (hợp với cả mã dán từ email)
    const value = field === 'code' ? event.target.value.replace(/\D/g, '').slice(0, 6) : event.target.value
    setValues((current) => ({ ...current, [field]: value }))
    setServerError('')
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateReset(values)
    setFieldErrors(errors)
    setServerError('')
    setNotice('')
    if (errors.code) return codeRef.current.focus()
    if (errors.newPassword) return newPasswordRef.current.focus()
    if (errors.confirmPassword) return confirmPasswordRef.current.focus()

    setSubmitting(true)
    try {
      await authApi.resetPassword({ email, ...values })
      navigate('/login', { replace: true, state: { notice: SUCCESS_NOTICE } })
    } catch (error) {
      setServerError(resetErrorMessage(error))
      // Giữ mật khẩu đã gõ, chỉ xoá mã để nhập lại
      setValues((current) => ({ ...current, code: '' }))
      setSubmitting(false)
    }
  }

  // BE không có endpoint gửi lại riêng: gửi lại chính là yêu cầu quên mật khẩu lần nữa
  const handleResend = async () => {
    setResending(true)
    setServerError('')
    setNotice('')
    try {
      await authApi.requestPasswordReset(email)
      setNotice('Đã gửi lại mã. Kiểm tra email của bạn.')
      restart()
    } catch (error) {
      setServerError(forgotErrorMessage(error))
    } finally {
      setResending(false)
    }
  }

  const passwordType = showPassword ? 'text' : 'password'

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="reset-title">
          <p className="lv-kicker">Khôi phục tài khoản</p>
          <h1 id="reset-title">Đặt lại mật khẩu.</h1>
          <p className="lv-auth-lead">
            Nếu <b>{email}</b> có tài khoản, mã 6 chữ số đã được gửi tới đó và có hiệu lực trong 5 phút. Nhập mã cùng mật
            khẩu mới của bạn.
          </p>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Mật khẩu mới</h2>

            {serverError && (
              <div className="lv-alert" role="alert" tabIndex={-1} ref={alertRef}>
                {serverError}
              </div>
            )}
            {notice && (
              <p className="lv-notice" role="status">
                {notice}
              </p>
            )}

            <div className="lv-field">
              <label htmlFor="reset-code">Mã xác thực</label>
              <input
                id="reset-code"
                ref={codeRef}
                className="lv-otp"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={values.code}
                onChange={handleChange('code')}
                readOnly={submitting}
                aria-invalid={Boolean(fieldErrors.code)}
                aria-describedby={fieldErrors.code ? 'reset-code-error' : undefined}
              />
              {fieldErrors.code && (
                <p id="reset-code-error" className="lv-field-error">
                  {fieldErrors.code}
                </p>
              )}
            </div>

            <div className="lv-field">
              <label htmlFor="reset-password">Mật khẩu mới</label>
              <div className="lv-input-wrap">
                <input
                  id="reset-password"
                  ref={newPasswordRef}
                  name="newPassword"
                  type={passwordType}
                  autoComplete="new-password"
                  maxLength={1024}
                  value={values.newPassword}
                  onChange={handleChange('newPassword')}
                  readOnly={submitting}
                  aria-invalid={Boolean(fieldErrors.newPassword)}
                  aria-describedby={`reset-password-hint${fieldErrors.newPassword ? ' reset-password-error' : ''}`}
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
              <p id="reset-password-hint" className="lv-hint-text">
                Tối thiểu 12 ký tự. Nên dùng một câu dài dễ nhớ.
              </p>
              {fieldErrors.newPassword && (
                <p id="reset-password-error" className="lv-field-error">
                  {fieldErrors.newPassword}
                </p>
              )}
            </div>

            <div className="lv-field">
              <label htmlFor="reset-confirm">Nhập lại mật khẩu mới</label>
              <input
                id="reset-confirm"
                ref={confirmPasswordRef}
                name="confirmPassword"
                type={passwordType}
                autoComplete="new-password"
                maxLength={1024}
                value={values.confirmPassword}
                onChange={handleChange('confirmPassword')}
                readOnly={submitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={fieldErrors.confirmPassword ? 'reset-confirm-error' : undefined}
              />
              {fieldErrors.confirmPassword && (
                <p id="reset-confirm-error" className="lv-field-error">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang đặt lại...' : 'Đặt lại mật khẩu'}
            </button>

            <div className="lv-auth-row lv-resend">
              <button type="button" className="lv-linkbtn" onClick={handleResend} disabled={remaining > 0 || resending}>
                {remaining > 0 ? `Gửi lại mã sau ${remaining}s` : 'Gửi lại mã'}
              </button>
            </div>

            <p className="lv-auth-foot">
              <Link to="/forgot-password" state={{ prefill: { email } }}>
                Đổi email
              </Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default ResetPasswordPage
