import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import GoogleCallbackPage from './pages/auth/GoogleCallbackPage'
import GoogleOtpPage from './pages/auth/GoogleOtpPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import RegisterVerifyPage from './pages/auth/RegisterVerifyPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import TwoFactorPage from './pages/auth/TwoFactorPage'
import ForbiddenPage from './pages/errors/ForbiddenPage'
import LandingPage from './pages/landing/LandingPage'

// Component gốc: khai báo các route. Các trang công khai nằm trong PublicLayout (header + footer chung).
// Các trang theo vai trò sẽ có layout riêng và được thêm dần vào đây.
function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login/2fa" element={<TwoFactorPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/verify" element={<RegisterVerifyPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/forgot-password/reset" element={<ResetPasswordPage />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="/auth/google/otp" element={<GoogleOtpPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<p className="lv-wrap lv-notfound">Không tìm thấy trang.</p>} />
      </Route>
    </Routes>
  )
}

export default App
