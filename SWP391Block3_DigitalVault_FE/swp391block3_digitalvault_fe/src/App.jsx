import { Route, Routes } from 'react-router-dom'
import LoginPage from './pages/auth/LoginPage'
import LandingPage from './pages/landing/LandingPage'

// Component gốc: khai báo các route. Các trang theo vai trò sẽ được thêm dần vào đây.
function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<p>Không tìm thấy trang.</p>} />
    </Routes>
  )
}

export default App
