import axiosClient from './axiosClient'
import * as authApi from './authApi'
import { clearTokens, getAccessToken, getRefreshToken, setAccessToken, setRefreshToken } from '../utils/tokenStorage'

// Sự kiện phát ra khi phiên không còn cứu được (refresh token hỏng hoặc hết hạn) để AuthContext đưa người dùng về đăng nhập
export const SESSION_EXPIRED_EVENT = 'lv:session-expired'

// Các endpoint xác thực không được tự làm mới: 401 ở đây là kết quả thật (sai mật khẩu, mã hết hạn...)
const NO_REFRESH_PATH = /^\/auth\/(login|refresh-token|logout|2fa\/|google\/|register|forgot-password|reset-password)/

const installed = new WeakSet()
// Nhiều request cùng hết hạn một lúc thì chỉ gọi refresh một lần và dùng chung kết quả
let refreshing = null

async function refreshTokens() {
  const refresh = getRefreshToken()
  if (!refresh) throw new Error('No refresh token')
  const tokens = await authApi.refreshToken(refresh)
  setAccessToken(tokens.accessToken)
  if (tokens.refreshToken) setRefreshToken(tokens.refreshToken)
}

// JWT của BE chỉ sống 15 phút. Khi một request bị 401, tự đổi refresh token lấy token mới rồi gọi lại đúng một lần.
// Gắn từ bên ngoài vào axiosClient để không phải sửa file axiosClient.js
export function setupAuthRefresh(client = axiosClient) {
  if (installed.has(client)) return
  installed.add(client)

  client.interceptors.response.use(undefined, async (error) => {
    const config = error.config
    const status = error.status ?? error.response?.status
    if (status !== 401 || !config || config._retried || NO_REFRESH_PATH.test(config.url ?? '')) throw error
    // Chưa đăng nhập thì không có gì để làm mới
    if (!getAccessToken()) throw error

    refreshing ??= refreshTokens().finally(() => {
      refreshing = null
    })
    try {
      await refreshing
    } catch {
      clearTokens()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      throw error
    }

    config._retried = true
    return client.request(config)
  })
}
