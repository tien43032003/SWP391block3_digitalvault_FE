import { useContext } from 'react'
import { AuthContext } from '../contexts/authContextValue'

// Hook lấy trạng thái và hàm xác thực. Chỉ dùng được bên trong AuthProvider
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider')
  }
  return context
}
