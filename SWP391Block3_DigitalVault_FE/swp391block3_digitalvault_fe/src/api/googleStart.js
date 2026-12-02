// Địa chỉ bắt đầu đăng nhập Google. Đây là điều hướng cả trang (không gọi bằng Axios) vì BE sẽ chuyển
// trình duyệt sang Google rồi quay lại FE. origin cho BE biết FE nào đang gọi để chuyển về đúng trang callback
export function googleStartUrl() {
  const base = import.meta.env.VITE_API_BASE_URL || '/api'
  return `${base}/auth/google/start?origin=${encodeURIComponent(window.location.origin)}`
}
