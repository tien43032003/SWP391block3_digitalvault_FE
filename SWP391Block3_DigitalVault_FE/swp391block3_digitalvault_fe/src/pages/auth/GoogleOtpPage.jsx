import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useCooldown } from '../../hooks/useCooldown'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles } from '../../utils/roleRoutes'
import { resendErrorMessage, twoFactorErrorMessage } from './authErrors'
import { validateOtp } from './authValidation'
import './auth.css'

// BE chỉ cho gửi mã mới sau 60 giây kể từ lần gửi trước
const RESEND_COOLDOWN_SECONDS = 60

// Đăng nhập Google bằng tài khoản mới: BE gửi OTP về email Google, nhập mã ở đây rồi mới tạo phiên.
// Challenge do trang callback mang sang qua location.state. Header, footer và <main> do PublicLayout cấp
function GoogleOtpPage() {
  const { isLoading, isAuthenticated, user, verifyGoogleOtp } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()
  const navigate = useNavigate()

  const [challenge, setChallenge] = useState(location.state?.challenge ?? null)
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const { remaining, restart } = useCooldown(RESEND_COOLDOWN_SECONDS)

  const codeRef = useRef(null)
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

  // Vào thẳng hoặc tải lại trang thì không còn challenge: bắt đầu lại từ trang đăng nhập
  if (!challenge) {
    return <Navigate to="/login" replace />
  }

  const handleChange = (event) => {
    // Chỉ giữ chữ số, tối đa 6 ký tự (hợp với cả mã dán từ email)
    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
    setFieldError('')
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const error = validateOtp(code)
    setFieldError(error ?? '')
    setServerError('')
    setNotice('')
    if (error) return codeRef.current.focus()

    setSubmitting(true)
    try {
      const result = await verifyGoogleOtp(challenge.challengeId, code)
      if (result.type === 'challenge') {
        navigate('/login/2fa', { replace: true, state: { challenge: result.data } })
        return
      }
      navigate(homeForRoles(result.data.roles), { replace: true })
    } catch (err) {
      setServerError(twoFactorErrorMessage(err))
      setCode('')
      setSubmitting(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    setServerError('')
    setNotice('')
    try {
      const next = await authApi.resendGoogleOtp(challenge.challengeId)
      setChallenge((current) => ({ ...current, ...next }))
      setNotice('Đã gửi lại mã. Kiểm tra email của bạn.')
      restart()
    } catch (err) {
      setServerError(resendErrorMessage(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="google-otp-title">
          <p className="lv-kicker">Đăng nhập bằng Google</p>
          <h1 id="google-otp-title">Xác nhận email của bạn.</h1>
          <p className="lv-auth-lead">
            Đây là lần đầu bạn dùng tài khoản Google này. Chúng tôi đã gửi mã 6 chữ số tới email Google của bạn, nhập mã
            để hoàn tất.
          </p>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Nhập mã xác nhận</h2>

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
              <label htmlFor="google-otp-code">Mã xác nhận</label>
              <input
                id="google-otp-code"
                ref={codeRef}
                className="lv-otp"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={code}
                onChange={handleChange}
                readOnly={submitting}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? 'google-otp-code-error' : undefined}
              />
              {fieldError && (
                <p id="google-otp-code-error" className="lv-field-error">
                  {fieldError}
                </p>
              )}
            </div>

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang xác nhận...' : 'Xác nhận'}
            </button>

            <div className="lv-auth-row lv-resend">
              <button type="button" className="lv-linkbtn" onClick={handleResend} disabled={remaining > 0 || resending}>
                {remaining > 0 ? `Gửi lại mã sau ${remaining}s` : 'Gửi lại mã'}
              </button>
            </div>

            <p className="lv-auth-foot">
              <Link to="/login">Quay lại đăng nhập</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default GoogleOtpPage
