// Lưu access token ở localStorage. Bọc try/catch vì localStorage có thể bị chặn (chế độ riêng tư...)
const ACCESS_TOKEN_KEY = 'dv_access_token'

export function getAccessToken() {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAccessToken(token) {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
  } catch {
    // Bỏ qua: không lưu được thì người dùng chỉ phải đăng nhập lại
  }
}

export function clearTokens() {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    // Bỏ qua
  }
}
