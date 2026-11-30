import axios from 'axios'
import { getAccessToken } from '../utils/tokenStorage'

const DEFAULT_ERROR_MESSAGE = 'Đã xảy ra lỗi, vui lòng thử lại.'
const NETWORK_ERROR_MESSAGE = 'Không kết nối được tới máy chủ.'

// Axios instance dùng chung cho toàn bộ ứng dụng.
// Mặc định gọi '/api' và để Vite proxy chuyển tới BE (xem vite.config.js), nên trình duyệt không bị CORS
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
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
  (error) => {
    const response = error.response
    error.status = response ? response.status : null
    error.errors = Array.isArray(response?.data?.errors) ? response.data.errors : []
    error.message = response
      ? response.data?.message || DEFAULT_ERROR_MESSAGE
      : NETWORK_ERROR_MESSAGE
    return Promise.reject(error)
  },
)

export default axiosClient
