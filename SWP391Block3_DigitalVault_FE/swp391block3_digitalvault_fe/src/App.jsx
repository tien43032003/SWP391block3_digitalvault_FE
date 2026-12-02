import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import LoginPage from './pages/auth/LoginPage'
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
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<p className="lv-wrap lv-notfound">Không tìm thấy trang.</p>} />
      </Route>
    </Routes>
  )
}

export default App
