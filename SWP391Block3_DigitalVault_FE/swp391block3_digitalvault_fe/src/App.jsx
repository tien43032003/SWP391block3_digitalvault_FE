import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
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
import OwnerArea from './pages/owner/OwnerArea'
import AssetDetailPage from './pages/owner/AssetDetailPage'
import AssetsPage from './pages/owner/AssetsPage'
import BeneficiariesPage from './pages/owner/BeneficiariesPage'
import VaultDetailPage from './pages/owner/VaultDetailPage'
import VaultsPage from './pages/owner/VaultsPage'

// Component gốc: khai báo các route. Các trang công khai nằm trong PublicLayout (header + footer chung).
// Khu vực theo vai trò nằm trong ProtectedRoute (chưa đăng nhập về /login, sai vai trò sang /403) và được thêm dần.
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
        <Route
          element={
            <ProtectedRoute allowedRoles={['Owner']}>
              <OwnerArea />
            </ProtectedRoute>
          }
        >
          <Route path="/owner/vaults" element={<VaultsPage />}>
            <Route path=":vaultId" element={<VaultDetailPage />} />
          </Route>
          <Route path="/owner/assets" element={<AssetsPage />}>
            <Route path=":assetId" element={<AssetDetailPage />} />
          </Route>
          <Route path="/owner/beneficiaries" element={<BeneficiariesPage />} />
        </Route>
        <Route path="*" element={<p className="lv-wrap lv-notfound">Không tìm thấy trang.</p>} />
      </Route>
    </Routes>
  )
}

export default App
