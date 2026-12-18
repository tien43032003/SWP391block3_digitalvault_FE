import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/authApi'
import GoogleButton from '../../components/GoogleButton'
import TiltCard from '../../components/TiltCard'
import { useAuth } from '../../hooks/useAuth'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { homeForRoles } from '../../utils/roleRoutes'
import { registerErrorResult } from './authErrors'
import { validateRegister } from './authValidation'
import './auth.css'

const FIELD_ORDER = ['fullName', 'email', 'password', 'confirmPassword']

// Ô nhập một dòng kèm nhãn và thông báo lỗi. Là component riêng để không đụng ref trong lúc render
function TextField({ field, label, value, error, onChange, readOnly, inputRef, ...inputProps }) {
  return (
    <div className="lv-field">
      <label htmlFor={`register-${field}`}>{label}</label>
      <input
        id={`register-${field}`}
        ref={inputRef}
        name={field}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `register-${field}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <p id={`register-${field}-error`} className="lv-field-error">
          {error}
        </p>
      )}
    </div>
  )
}

// Đăng ký bước 1: nhập thông tin, BE gửi mã OTP tới email rồi chuyển sang /register/verify.
// Header, footer và thẻ <main> do PublicLayout cấp
function RegisterPage() {
  const { isLoading, isAuthenticated, user } = useAuth()
  const { motionOff } = useLayoutContext()
  const location = useLocation()
  const navigate = useNavigate()

  // Quay lại từ bước OTP ("Sửa thông tin") thì điền sẵn họ tên và email; mật khẩu thì không mang lại
  const prefill = location.state?.prefill
  const [values, setValues] = useState({
    fullName: prefill?.fullName ?? '',
    email: prefill?.email ?? '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fullNameRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const confirmPasswordRef = useRef(null)
  const alertRef = useRef(null)

  // Chỉ gọi trong trình xử lý sự kiện (không gọi lúc render) để đưa tiêu điểm tới ô theo tên
  const focusField = (field) => {
    const byField = { fullName: fullNameRef, email: emailRef, password: passwordRef, confirmPassword: confirmPasswordRef }
    byField[field].current?.focus()
  }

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

  const handleChange = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }))
    setServerError('')
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }))
  }

  const focusFirstError = (errors) => {
    const first = FIELD_ORDER.find((field) => errors[field])
    if (first) focusField(first)
    return Boolean(first)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateRegister(values)
    setFieldErrors(errors)
    setServerError('')
    if (focusFirstError(errors)) return

    const form = { ...values, fullName: values.fullName.trim(), email: values.email.trim() }
    setSubmitting(true)
    try {
      const challenge = await authApi.requestRegister(form)
      navigate('/register/verify', { state: { challenge, form } })
    } catch (error) {
      const { field, message } = registerErrorResult(error)
      if (field) {
        setFieldErrors({ [field]: message })
        focusField(field)
      } else {
        setServerError(message)
      }
      setSubmitting(false)
    }
  }

  const passwordType = showPassword ? 'text' : 'password'

  return (
    <div className="lv-auth">
      <div className="lv-wrap lv-auth-grid">
        <section className="lv-auth-copy" aria-labelledby="register-title">
          <p className="lv-kicker">Đăng ký</p>
          <h1 id="register-title">Tạo tài khoản DigitalVault.</h1>
          <p className="lv-auth-lead">Chỉ mất khoảng một phút. Chúng tôi sẽ gửi mã xác nhận tới email của bạn.</p>
          <ol className="lv-steps" aria-label="Các bước đăng ký">
            <li className="lv-step-on" aria-current="step">
              <span aria-hidden="true">1</span> Nhập thông tin
            </li>
            <li>
              <span aria-hidden="true">2</span> Xác nhận email
            </li>
          </ol>
        </section>

        <div className="lv-auth-panel">
          <TiltCard as="form" className="lv-auth-card" motionOff={motionOff} max={4} onSubmit={handleSubmit} noValidate>
            <h2 className="lv-auth-card-title">Thông tin đăng ký</h2>

            {serverError && (
              <div className="lv-alert" role="alert" tabIndex={-1} ref={alertRef}>
                {serverError}
              </div>
            )}

            <TextField
              field="fullName"
              label="Họ và tên"
              type="text"
              autoComplete="name"
              maxLength={100}
              autoFocus
              value={values.fullName}
              error={fieldErrors.fullName}
              onChange={handleChange('fullName')}
              readOnly={submitting}
              inputRef={fullNameRef}
            />
            <TextField
              field="email"
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={150}
              value={values.email}
              error={fieldErrors.email}
              onChange={handleChange('email')}
              readOnly={submitting}
              inputRef={emailRef}
            />

            <div className="lv-field">
              <label htmlFor="register-password">Mật khẩu</label>
              <div className="lv-input-wrap">
                <input
                  id="register-password"
                  ref={passwordRef}
                  name="password"
                  type={passwordType}
                  autoComplete="new-password"
                  maxLength={1024}
                  value={values.password}
                  onChange={handleChange('password')}
                  readOnly={submitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={`register-password-hint${fieldErrors.password ? ' register-password-error' : ''}`}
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
              <p id="register-password-hint" className="lv-hint-text">
                Tối thiểu 12 ký tự. Nên dùng một câu dài dễ nhớ.
              </p>
              {fieldErrors.password && (
                <p id="register-password-error" className="lv-field-error">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <TextField
              field="confirmPassword"
              label="Nhập lại mật khẩu"
              type={passwordType}
              autoComplete="new-password"
              maxLength={1024}
              value={values.confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={handleChange('confirmPassword')}
              readOnly={submitting}
              inputRef={confirmPasswordRef}
            />

            <button type="submit" className="lv-btn lv-gold lv-block" disabled={submitting} aria-busy={submitting}>
              {submitting && <span className="lv-spin" aria-hidden="true" />}
              {submitting ? 'Đang gửi mã...' : 'Tạo tài khoản'}
            </button>

            <p className="lv-or">
              <span>hoặc</span>
            </p>
            <GoogleButton label="Đăng ký với Google" />

            <p className="lv-auth-foot">
              Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
            </p>
          </TiltCard>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
