// Chuyển lỗi từ API đăng nhập thành thông báo tiếng Việt cho người dùng.
// Dựa vào mã trạng thái chứ không dùng message của BE (đang là tiếng Anh và có thể lộ chi tiết nội bộ)
export function loginErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 401) return 'Email hoặc mật khẩu không đúng.'
  if (status === 429) return 'Bạn đã thử quá nhiều lần. Đợi một lát rồi thử lại.'
  if (status === 400) return 'Thông tin chưa hợp lệ. Kiểm tra lại email và mật khẩu.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}

// Lỗi khi xác nhận mã 2FA. BE dùng chung mã 400 cho sai mã, mã hết hạn và quá số lần thử nên không phân biệt được
export function twoFactorErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 400) return 'Mã không đúng hoặc đã hết hạn. Kiểm tra lại hoặc gửi mã mới.'
  if (status === 429) return 'Bạn đã thử quá nhiều lần. Đợi một lát rồi thử lại.'
  if (status === 409) return 'Cấu hình tài khoản đã thay đổi. Hãy đăng nhập lại.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}

// Lỗi khi gửi lại mã 2FA (BE giới hạn 60 giây giữa hai lần gửi)
export function resendErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 429) return 'Đợi khoảng 1 phút rồi gửi lại mã.'
  return 'Không gửi lại được mã, vui lòng thử lại.'
}
