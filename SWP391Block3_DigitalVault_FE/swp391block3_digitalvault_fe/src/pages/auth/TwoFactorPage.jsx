import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles, safeRedirectPath } from '../../utils/roleRoutes'
import { resendErrorMessage, twoFactorErrorMessage } from './authErrors'
import { validateOtp } from './authValidation'
import './auth.css'

// BE chỉ cho gửi mã mới sau 60 giây kể từ lần gửi trước
const RESEND_COOLDOWN_SECONDS = 60

// Trang nhập mã xác thực hai bước. Challenge do trang đăng nhập mang sang qua location.state.
// Header, footer và thẻ <main> do PublicLayout cấp
function TwoFactorPage() {
  const { isLoading, isAuthenticated, user, completeTwoFactor } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()

  const [challenge, setChallenge] = useState(location.state?.challenge ?? null)
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  // Đếm theo mốc thời gian thay vì trừ từng giây, để vẫn đúng khi tab bị trình duyệt làm chậm
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_COOLDOWN_SECONDS * 1000)
  const [now, setNow] = useState(() => Date.now())
  const cooldown = Math.max(0, Math.ceil((resendAt - now) / 1000))

  const codeRef = useRef(null)
  const alertRef = useRef(null)

  // Cập nhật đồng hồ mỗi giây, chỉ trong lúc còn đếm ngược
  const counting = cooldown > 0
  useEffect(() => {
    if (!counting) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [counting])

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

  // Đăng nhập xong thì AuthContext có user, trang này tự chuyển tới đích
  if (isAuthenticated) {
    return <Navigate to={cameFrom ?? homeForRoles(user?.roles)} replace />
  }

  // Vào thẳng hoặc tải lại trang thì không còn challenge: quay về bước đăng nhập
  if (!challenge) {
    return <Navigate to="/login" replace />
  }

  const isEmail = challenge.method === 'Email'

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
      await completeTwoFactor(challenge.challengeId, code)
    } catch (err) {
      setServerError(twoFactorErrorMessage(err))
      setCode('')
      setSubmitting(false)
      codeRef.current?.focus()
    }
  }

  const handleResend = async () => {
    setResending(true)
    setServerError('')
    setNotice('')
    try {
      const next = await authApi.resend2fa(challenge.challengeId)
      setChallenge((current) => ({ ...current, ...next }))
      setNotice('Đã gửi lại mã. Kiểm tra email của bạn.')
      setNow(Date.now())
      setResendAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000)
    } catch (err) {
      setServerError(resendErrorMessage(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="twofa-title">
          <p className="lv-kicker">Bước cuối cùng</p>
          <h1 id="twofa-title">Xác thực hai bước</h1>
          <p className="lv-auth-lead">
            {isEmail
              ? 'Chúng tôi đã gửi mã 6 chữ số tới email của bạn. Nhập mã để hoàn tất đăng nhập.'
              : 'Mở ứng dụng xác thực trên điện thoại và nhập mã 6 chữ số hiện trong đó.'}
          </p>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Nhập mã xác thực</h2>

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
              <label htmlFor="twofa-code">Mã xác thực</label>
              <input
                id="twofa-code"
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
                aria-describedby={fieldError ? 'twofa-code-error' : undefined}
              />
              {fieldError && (
                <p id="twofa-code-error" className="lv-field-error">
                  {fieldError}
                </p>
              )}
            </div>

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang xác nhận...' : 'Xác nhận'}
            </button>

            {isEmail && (
              <div className="lv-auth-row lv-resend">
                <button type="button" className="lv-linkbtn" onClick={handleResend} disabled={cooldown > 0 || resending}>
                  {cooldown > 0 ? `Gửi lại mã sau ${cooldown}s` : 'Gửi lại mã'}
                </button>
              </div>
            )}

            <p className="lv-auth-foot">
              <Link to="/login">Quay lại đăng nhập</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default TwoFactorPage
