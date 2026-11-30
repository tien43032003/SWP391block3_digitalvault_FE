import { Route, Routes } from 'react-router-dom'

// Component gốc: khai báo các route. Các trang theo vai trò sẽ được thêm dần vào đây.
function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Digital Vault</h1>} />
      <Route path="*" element={<p>Không tìm thấy trang.</p>} />
    </Routes>
  )
}

export default App
