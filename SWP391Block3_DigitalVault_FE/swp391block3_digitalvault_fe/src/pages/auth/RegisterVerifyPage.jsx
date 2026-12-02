import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useCooldown } from '../../hooks/useCooldown'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles } from '../../utils/roleRoutes'
import { confirmRegisterErrorMessage, registerErrorResult } from './authErrors'
import { validateOtp } from './authValidation'
import './auth.css'

// BE chỉ cho yêu cầu mã mới sau 60 giây kể từ lần gửi trước
const RESEND_COOLDOWN_SECONDS = 60
const SUCCESS_NOTICE = 'Tạo tài khoản thành công. Hãy đăng nhập để tiếp tục.'

// Đăng ký bước 2: nhập mã OTP đã gửi tới email. Challenge và dữ liệu form do bước 1 mang sang qua location.state.
// Header, footer và thẻ <main> do PublicLayout cấp
function RegisterVerifyPage() {
  const { isLoading, isAuthenticated, user } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()
  const navigate = useNavigate()

  const form = location.state?.form ?? null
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

  // Vào thẳng hoặc tải lại trang thì không còn dữ liệu (mật khẩu không được lưu lại): quay về bước 1
  if (!challenge || !form) {
    return <Navigate to="/register" replace />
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
      await authApi.confirmRegister(challenge.challengeId, code)
      navigate('/login', { replace: true, state: { notice: SUCCESS_NOTICE } })
    } catch (err) {
      setServerError(confirmRegisterErrorMessage(err))
      setCode('')
      setSubmitting(false)
      codeRef.current?.focus()
    }
  }

  // BE không có endpoint gửi lại riêng: gửi lại chính là yêu cầu đăng ký lần nữa, được challenge mới
  const handleResend = async () => {
    setResending(true)
    setServerError('')
    setNotice('')
    try {
      setChallenge(await authApi.requestRegister(form))
      setNotice('Đã gửi lại mã. Kiểm tra email của bạn.')
      restart()
    } catch (err) {
      setServerError(registerErrorResult(err).message)
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="verify-title">
          <p className="lv-kicker">Đăng ký</p>
          <h1 id="verify-title">Xác nhận email của bạn.</h1>
          <p className="lv-auth-lead">
            Chúng tôi đã gửi mã 6 chữ số tới <b>{form.email}</b>. Mã có hiệu lực trong 5 phút.
          </p>
          <ol className="lv-steps" aria-label="Các bước đăng ký">
            <li>
              <span aria-hidden="true">1</span> Nhập thông tin
            </li>
            <li className="lv-step-on" aria-current="step">
              <span aria-hidden="true">2</span> Xác nhận email
            </li>
          </ol>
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
              <label htmlFor="verify-code">Mã xác nhận</label>
              <input
                id="verify-code"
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
                aria-describedby={fieldError ? 'verify-code-error' : undefined}
              />
              {fieldError && (
                <p id="verify-code-error" className="lv-field-error">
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
              <Link to="/register" state={{ prefill: { fullName: form.fullName, email: form.email } }}>
                Sửa thông tin
              </Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default RegisterVerifyPage
