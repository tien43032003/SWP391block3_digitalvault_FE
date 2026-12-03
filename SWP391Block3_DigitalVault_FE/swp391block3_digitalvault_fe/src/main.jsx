import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
import App from './App.jsx'
import { setupAuthRefresh } from './api/authRefresh'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { purgeLegacyTokens } from './utils/tokenStorage'

// Token giờ chỉ sống trong tab (sessionStorage). Xoá token kiểu cũ còn ở localStorage của phiên bản trước
purgeLegacyTokens()

// Bật tự làm mới token khi gặp 401 (JWT của BE chỉ sống 15 phút)
setupAuthRefresh()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
