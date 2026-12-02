import axiosClient from './axiosClient'

// Các hàm gọi API xác thực. BE trả thẳng DTO (không bọc ApiResponse).

// Đăng nhập bằng email + mật khẩu.
// BE trả 200 kèm token (đăng nhập thẳng) hoặc 202 kèm challenge (phải qua 2FA)
export async function login(email, password) {
  const response = await axiosClient.post('/auth/login', { email, password })
  if (response.status === 202) {
    return { type: 'challenge', data: response.data }
  }
  return { type: 'token', data: response.data }
}

// Xác thực mã OTP 6 số của bước 2FA, trả về token
export async function verify2fa(challengeId, code) {
  const response = await axiosClient.post('/auth/2fa/verify', { challengeId, code })
  return response.data
}

// Gửi lại mã OTP cho challenge đang chờ
export async function resend2fa(challengeId) {
  const response = await axiosClient.post('/auth/2fa/resend', { challengeId })
  return response.data
}

// Đăng ký bước 1: gửi thông tin, BE gửi OTP về email và trả challenge.
// Gọi lại hàm này (sau 60 giây) cũng chính là cách gửi lại mã
export async function requestRegister({ fullName, email, password, confirmPassword }) {
  const response = await axiosClient.post('/auth/register/request', { fullName, email, password, confirmPassword })
  return response.data
}

// Đăng ký bước 2: xác nhận OTP để BE tạo tài khoản (không trả token, người dùng phải đăng nhập sau đó)
export async function confirmRegister(challengeId, code) {
  const response = await axiosClient.post('/auth/register/confirm', { challengeId, code })
  return response.data
}

// Quên mật khẩu bước 1: BE gửi OTP về email. BE luôn trả cùng thông báo dù email có tồn tại hay không.
// Gọi lại hàm này (sau 60 giây) cũng chính là cách gửi lại mã
export async function requestPasswordReset(email) {
  const response = await axiosClient.post('/auth/forgot-password', { email })
  return response.data
}

// Quên mật khẩu bước 2: gửi OTP cùng mật khẩu mới để đặt lại (không cần gọi verify-otp riêng)
export async function resetPassword({ email, code, newPassword, confirmPassword }) {
  const response = await axiosClient.post('/auth/reset-password', { email, code, newPassword, confirmPassword })
  return response.data
}

// BE bắt buộc header này cho các lệnh ghi của luồng Google (dựa vào cookie tạm của trình duyệt)
const GOOGLE_HEADERS = { 'X-Vault-Request': '1' }

// 202 nghĩa là tài khoản bật 2FA và phải qua bước /login/2fa; 200 là đăng nhập xong
function toLoginResult(response) {
  return response.status === 202 ? { type: 'challenge', data: response.data } : { type: 'token', data: response.data }
}

// Sau khi Google chuyển về FE: lấy trạng thái đăng nhập đang chờ (cần OTP email hay hoàn tất luôn)
export async function getGoogleChallenge() {
  const response = await axiosClient.get('/auth/google/challenge')
  return response.data
}

// Hoàn tất đăng nhập Google cho tài khoản đã có (không cần OTP)
export async function completeGoogle(challengeId) {
  const response = await axiosClient.post('/auth/google/complete', { challengeId }, { headers: GOOGLE_HEADERS })
  return toLoginResult(response)
}

// Xác nhận OTP email của tài khoản Google mới
export async function verifyGoogleOtp(challengeId, code) {
  const response = await axiosClient.post('/auth/google/otp/verify', { challengeId, code }, { headers: GOOGLE_HEADERS })
  return toLoginResult(response)
}

// Gửi lại OTP, BE trả challenge mới
export async function resendGoogleOtp(challengeId) {
  const response = await axiosClient.post('/auth/google/otp/resend', { challengeId }, { headers: GOOGLE_HEADERS })
  return response.data
}

// Lấy thông tin người dùng đang đăng nhập
export async function getMe() {
  const response = await axiosClient.get('/auth/me')
  return response.data
}

// Đổi refresh token lấy cặp token mới
export async function refreshToken(token) {
  const response = await axiosClient.post('/auth/refresh-token', { refreshToken: token })
  return response.data
}

// Đăng xuất: thu hồi refresh token ở BE
export async function logout(token) {
  await axiosClient.post('/auth/logout', { refreshToken: token })
}
