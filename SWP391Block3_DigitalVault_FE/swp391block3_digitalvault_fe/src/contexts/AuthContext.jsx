import { useCallback, useEffect, useMemo, useState } from 'react'
import * as authApi from '../api/authApi'
import { SESSION_EXPIRED_EVENT } from '../api/authRefresh'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../utils/tokenStorage'
import { clearKeys } from '../utils/keyStore'
import { clearActiveKey } from '../utils/signingKey'
import { AuthContext } from './authContextValue'

// Lưu cặp token mà BE trả về (refresh token có thể vắng mặt)
function saveTokens(tokenDto) {
  setAccessToken(tokenDto.accessToken)
  if (tokenDto.refreshToken) {
    setRefreshToken(tokenDto.refreshToken)
  }
}

// Khôi phục phiên: thử /me bằng access token; hết hạn thì đổi refresh token rồi thử lại một lần.
// Trả về user, hoặc null nếu không khôi phục được (token đã bị xoá)
async function restoreSession() {
  if (getAccessToken()) {
    try {
      return await authApi.getMe()
    } catch {
      // Access token hết hạn hoặc không hợp lệ: thử refresh bên dưới
    }
  }

  const refresh = getRefreshToken()
  if (refresh) {
    try {
      saveTokens(await authApi.refreshToken(refresh))
      return await authApi.getMe()
    } catch {
      // Refresh token cũng không dùng được
    }
  }

  clearTokens()
  return null
}

// Cung cấp trạng thái đăng nhập cho toàn ứng dụng
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Khôi phục phiên một lần khi ứng dụng mở
  useEffect(() => {
    let cancelled = false
    restoreSession().then((restoredUser) => {
      if (!cancelled) {
        setUser(restoredUser)
        setIsLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Phiên không còn làm mới được (refresh token hỏng hoặc hết hạn): token đã bị xoá, đưa người dùng về trạng thái chưa đăng nhập
  useEffect(() => {
    const handleExpired = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [])

  // Lưu token rồi nạp thông tin người dùng
  const startSession = useCallback(async (tokenDto) => {
    saveTokens(tokenDto)
    const sessionUser = await authApi.getMe()
    setUser(sessionUser)
    return sessionUser
  }, [])

  // Trả về { type: 'token' } khi đăng nhập xong, hoặc { type: 'challenge', data } khi cần 2FA
  const login = useCallback(
    async (email, password) => {
      const result = await authApi.login(email, password)
      if (result.type === 'token') {
        return { ...result, user: await startSession(result.data) }
      }
      return result
    },
    [startSession],
  )

  // Hoàn tất đăng nhập Google cho tài khoản đã có. Trả về như login: { type: 'token' } hoặc { type: 'challenge', data }
  const loginWithGoogle = useCallback(
    async (challengeId) => {
      const result = await authApi.completeGoogle(challengeId)
      if (result.type === 'token') {
        await startSession(result.data)
      }
      return result
    },
    [startSession],
  )

  // Xác nhận OTP email của tài khoản Google mới, kết quả giống loginWithGoogle
  const verifyGoogleOtp = useCallback(
    async (challengeId, code) => {
      const result = await authApi.verifyGoogleOtp(challengeId, code)
      if (result.type === 'token') {
        await startSession(result.data)
      }
      return result
    },
    [startSession],
  )

  const completeTwoFactor = useCallback(
    async (challengeId, code) => {
      await startSession(await authApi.verify2fa(challengeId, code))
    },
    [startSession],
  )

  // Đăng xuất luôn xoá phiên ở FE, kể cả khi BE lỗi
  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    try {
      await authApi.logout(refresh)
    } catch {
      // Bỏ qua lỗi: phiên cục bộ vẫn phải bị xoá
    }
    clearTokens()
    // Khóa ký chỉ thuộc phiên đăng nhập: xóa khỏi bộ nhớ và nơi nhớ khóa
    clearActiveKey()
    clearKeys()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      loginWithGoogle,
      verifyGoogleOtp,
      completeTwoFactor,
      logout,
    }),
    [user, isLoading, login, loginWithGoogle, verifyGoogleOtp, completeTwoFactor, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
