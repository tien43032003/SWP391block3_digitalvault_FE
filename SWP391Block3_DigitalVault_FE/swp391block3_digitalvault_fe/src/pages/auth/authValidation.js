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
