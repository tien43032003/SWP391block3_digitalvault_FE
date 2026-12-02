const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

// Kiểm tra form đăng nhập ở phía FE. Trả về đối tượng lỗi theo từng ô; rỗng nghĩa là hợp lệ
export function validateLogin({ email, password }) {
  const errors = {}
  const trimmed = email.trim()

  if (!trimmed) errors.email = 'Nhập email'
  else if (!EMAIL_PATTERN.test(trimmed)) errors.email = 'Email chưa đúng định dạng'

  if (!password) errors.password = 'Nhập mật khẩu'

  return errors
}

// Kiểm tra mã OTP 6 chữ số của bước 2FA. Trả về thông báo lỗi, hoặc undefined nếu hợp lệ
export function validateOtp(code) {
  if (!code) return 'Nhập mã xác thực'
  if (!/^\d{6}$/.test(code)) return 'Mã gồm đúng 6 chữ số'
  return undefined
}

// BE yêu cầu mật khẩu từ 12 ký tự; không cắt khoảng trắng vì BE so sánh nguyên văn
const MIN_PASSWORD_LENGTH = 12
const MAX_FULL_NAME_LENGTH = 100

// Kiểm tra form đăng ký ở phía FE. Trả về đối tượng lỗi theo từng ô; rỗng nghĩa là hợp lệ
export function validateRegister({ fullName, email, password, confirmPassword }) {
  const errors = {}
  const name = fullName.trim()
  const trimmedEmail = email.trim()

  if (!name) errors.fullName = 'Nhập họ tên'
  else if (name.length > MAX_FULL_NAME_LENGTH) errors.fullName = 'Họ tên tối đa 100 ký tự'

  if (!trimmedEmail) errors.email = 'Nhập email'
  else if (!EMAIL_PATTERN.test(trimmedEmail)) errors.email = 'Email chưa đúng định dạng'

  if (!password) errors.password = 'Nhập mật khẩu'
  else if (password.length < MIN_PASSWORD_LENGTH) errors.password = 'Mật khẩu cần tối thiểu 12 ký tự'

  if (!confirmPassword) errors.confirmPassword = 'Nhập lại mật khẩu'
  else if (confirmPassword !== password) errors.confirmPassword = 'Mật khẩu nhập lại chưa khớp'

  return errors
}
