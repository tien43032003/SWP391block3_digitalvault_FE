import { createContext } from 'react'

// Context chứa trạng thái đăng nhập. Tách riêng khỏi AuthProvider để giữ quy tắc react-refresh của ESLint
export const AuthContext = createContext(null)
