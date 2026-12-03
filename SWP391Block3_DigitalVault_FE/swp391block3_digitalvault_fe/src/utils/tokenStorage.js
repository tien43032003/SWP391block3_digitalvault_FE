// Lưu access token và refresh token ở sessionStorage: token chỉ sống trong tab, đóng tab là mất phiên (đăng xuất).
// Nhiều tab không dùng chung phiên, và tải lại trang (F5) vẫn giữ phiên.
// Bọc try/catch vì kho lưu trữ có thể bị chặn (chế độ riêng tư...).
// Mọi thao tác token đều đi qua file này để sau này đổi nơi lưu (vd cookie httpOnly) chỉ sửa một chỗ
const ACCESS_TOKEN_KEY = 'dv_access_token'
const REFRESH_TOKEN_KEY = 'dv_refresh_token'

function readItem(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeItem(key, value) {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // Bỏ qua: không lưu được thì người dùng chỉ phải đăng nhập lại
  }
}

function removeItem(key) {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Bỏ qua
  }
}

// Phiên bản trước lưu token ở localStorage (tồn tại mãi sau khi đóng tab). Xoá chúng để không để lại token cũ trên máy
export function purgeLegacyTokens() {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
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

// Xoá cả hai token (dùng khi đăng xuất hoặc phiên hết hạn), kể cả token kiểu cũ còn sót ở localStorage
export function clearTokens() {
  removeItem(ACCESS_TOKEN_KEY)
  removeItem(REFRESH_TOKEN_KEY)
  purgeLegacyTokens()
}
