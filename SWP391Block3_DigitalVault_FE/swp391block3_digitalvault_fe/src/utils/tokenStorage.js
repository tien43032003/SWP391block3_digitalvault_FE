// Lưu access token và refresh token ở localStorage. Bọc try/catch vì localStorage có thể bị chặn (chế độ riêng tư...)
// Mọi thao tác token đều đi qua file này để sau này đổi nơi lưu (vd cookie httpOnly) chỉ sửa một chỗ
const ACCESS_TOKEN_KEY = 'dv_access_token'
const REFRESH_TOKEN_KEY = 'dv_refresh_token'

function readItem(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeItem(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Bỏ qua: không lưu được thì người dùng chỉ phải đăng nhập lại
  }
}

function removeItem(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Bỏ qua
  }
}

export function getAccessToken() {
  return readItem(ACCESS_TOKEN_KEY)
}

export function setAccessToken(token) {
  writeItem(ACCESS_TOKEN_KEY, token)
}

export function getRefreshToken() {
  return readItem(REFRESH_TOKEN_KEY)
}

export function setRefreshToken(token) {
  writeItem(REFRESH_TOKEN_KEY, token)
}

// Xoá cả hai token (dùng khi đăng xuất hoặc phiên hết hạn)
export function clearTokens() {
  removeItem(ACCESS_TOKEN_KEY)
  removeItem(REFRESH_TOKEN_KEY)
}
