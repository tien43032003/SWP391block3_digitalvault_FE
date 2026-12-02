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

// Lỗi khi gửi thông tin đăng ký (bước 1). Trả về { message, field? }: field cho biết ô cần gắn lỗi.
// BE trả mã lỗi trong response.data.code (vd EMAIL_ALREADY_EXISTS) chứ không đưa vào message
export function registerErrorResult(error) {
  const status = error?.status

  if (status === null) return { message: 'Không kết nối được tới máy chủ.' }
  if (status === 409) {
    if (error.response?.data?.code === 'EMAIL_ALREADY_EXISTS') {
      return { field: 'email', message: 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.' }
    }
    return { message: 'Thông tin này đã được đăng ký bởi tài khoản khác.' }
  }
  if (status === 429) return { message: 'Đợi khoảng 1 phút rồi thử lại.' }
  if (status === 503) return { message: 'Chưa gửi được email xác nhận. Vui lòng thử lại sau.' }
  if (status === 400) return { message: 'Thông tin chưa hợp lệ. Kiểm tra lại các ô.' }
  return { message: 'Đã xảy ra lỗi, vui lòng thử lại.' }
}

// Lỗi khi xác nhận OTP đăng ký (bước 2)
export function confirmRegisterErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 400) return 'Mã không đúng hoặc đã hết hạn. Kiểm tra lại hoặc gửi mã mới.'
  if (status === 409) return 'Thông tin này đã được đăng ký bởi tài khoản khác. Hãy quay lại và dùng thông tin khác.'
  if (status === 429) return 'Bạn đã thử quá nhiều lần. Đợi một lát rồi thử lại.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}

// Lỗi khi yêu cầu mã quên mật khẩu. BE luôn trả thành công dù email có tồn tại hay không,
// nên không có thông báo nào được phép tiết lộ email đó đã đăng ký hay chưa
export function forgotErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 429) return 'Đợi khoảng 1 phút rồi thử lại.'
  if (status === 503) return 'Chưa gửi được email. Vui lòng thử lại sau.'
  if (status === 400) return 'Kiểm tra lại email rồi thử lại.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}

// Lỗi khi đặt lại mật khẩu. BE dùng chung mã 400 cho sai mã, mã hết hạn và mật khẩu không hợp lệ
export function resetErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 400) return 'Mã không đúng hoặc đã hết hạn. Kiểm tra lại hoặc gửi mã mới.'
  if (status === 429) return 'Bạn đã thử quá nhiều lần. Đợi một lát rồi thử lại.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}

// Lỗi trong luồng Google sau khi quay về FE. Không dùng message của BE (tiếng Anh, có thể lộ chi tiết nội bộ)
export function googleErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (status === 400 || status === 401 || status === 404) {
    return 'Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ. Hãy thử lại từ đầu.'
  }
  if (status === 409) return 'Tài khoản Google đã thay đổi. Hãy bắt đầu đăng nhập lại.'
  if (status === 429) return 'Bạn đã thử quá nhiều lần. Đợi một lát rồi thử lại.'
  if (status === 503) return 'Đăng nhập bằng Google chưa dùng được. Vui lòng thử lại sau.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}
