import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles } from '../../utils/roleRoutes'
import { forgotErrorMessage } from './authErrors'
import { validateForgot } from './authValidation'
import './auth.css'

// Quên mật khẩu bước 1: nhập email, BE gửi mã OTP rồi chuyển sang /forgot-password/reset.
// BE luôn trả thành công dù email có tồn tại hay không, nên trang này cũng không bao giờ tiết lộ điều đó.
// Header, footer và thẻ <main> do PublicLayout cấp
function ForgotPasswordPage() {
  const { isLoading, isAuthenticated, user } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()
  const navigate = useNavigate()

  // Quay lại từ bước đặt lại ("Đổi email") thì điền sẵn email
  const [email, setEmail] = useState(location.state?.prefill?.email ?? '')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const emailRef = useRef(null)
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

  const handleChange = (event) => {
    setEmail(event.target.value)
    setFieldError('')
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateForgot({ email })
    setFieldError(errors.email ?? '')
    setServerError('')
    if (errors.email) return emailRef.current.focus()

    const trimmed = email.trim()
    setSubmitting(true)
    try {
      await authApi.requestPasswordReset(trimmed)
      navigate('/forgot-password/reset', { state: { email: trimmed } })
    } catch (error) {
      setServerError(forgotErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="forgot-title">
          <p className="lv-kicker">Khôi phục tài khoản</p>
          <h1 id="forgot-title">Quên mật khẩu?</h1>
          <p className="lv-auth-lead">
            Nhập email đăng nhập của bạn. Nếu email có tài khoản, chúng tôi sẽ gửi một mã 6 chữ số để bạn đặt mật khẩu mới.
          </p>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Gửi mã đặt lại</h2>

            {serverError && (
              <div className="lv-alert" role="alert" tabIndex={-1} ref={alertRef}>
                {serverError}
              </div>
            )}

            <div className="lv-field">
              <label htmlFor="forgot-email">Email</label>
              <input
                id="forgot-email"
                ref={emailRef}
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                maxLength={150}
                autoFocus
                value={email}
                onChange={handleChange}
                readOnly={submitting}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? 'forgot-email-error' : undefined}
              />
              {fieldError && (
                <p id="forgot-email-error" className="lv-field-error">
                  {fieldError}
                </p>
              )}
            </div>

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang gửi mã...' : 'Gửi mã'}
            </button>

            <p className="lv-auth-foot">
              <Link to="/login">Quay lại đăng nhập</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
