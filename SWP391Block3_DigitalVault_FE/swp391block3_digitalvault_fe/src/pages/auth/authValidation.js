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
