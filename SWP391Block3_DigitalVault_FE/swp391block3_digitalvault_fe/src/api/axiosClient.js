import axios from 'axios'
import { getAccessToken } from '../utils/tokenStorage'

const DEFAULT_ERROR_MESSAGE = 'Đã xảy ra lỗi, vui lòng thử lại.'
const NETWORK_ERROR_MESSAGE = 'Không kết nối được tới máy chủ.'
export const BENEFICIARY_OTP_REQUIRED_EVENT = 'lv:beneficiary-otp-required'

export function requiresBeneficiaryOtp(error) {
  return error?.status === 403 && error.response?.data?.detail === 'Verify beneficiary identity using OTP first.'
}

// Axios instance dùng chung cho toàn bộ ứng dụng.
// Mặc định gọi '/api' và để Vite proxy chuyển tới BE (xem vite.config.js), nên trình duyệt không bị CORS
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { Accept: 'application/json' },
})

// Gắn JWT vào mọi request nếu đang có token
axiosClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Chuẩn hoá lỗi: luôn có message, errors (mảng) và status (null nếu không có phản hồi)
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const response = error.response
    error.status = response ? response.status : null
    // Tải tài liệu dùng responseType blob, kể cả khi BE trả lỗi xác minh dưới dạng JSON.
    if (error.status === 403 && response.data instanceof Blob && response.data.type.includes('json')) {
      try {
        response.data = JSON.parse(await response.data.text())
      } catch {
        // Giữ dữ liệu gốc để xử lý 403 theo cách thông thường.
      }
    }
    if (requiresBeneficiaryOtp(error)) {
      window.dispatchEvent(new Event(BENEFICIARY_OTP_REQUIRED_EVENT))
    }
    error.errors = Array.isArray(response?.data?.errors) ? response.data.errors : []
    error.message = response
      ? response.data?.message || response.data?.detail || DEFAULT_ERROR_MESSAGE
      : NETWORK_ERROR_MESSAGE
    return Promise.reject(error)
  },
)

export default axiosClient
