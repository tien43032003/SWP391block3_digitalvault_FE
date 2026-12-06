// Chuyển lỗi từ API Owner thành thông báo tiếng Việt. Dựa vào mã trạng thái và mã lỗi chứ không dùng message của BE
// (tiếng Anh và có thể lộ chi tiết nội bộ). BE đặt mã lỗi trong response.data.code

// Gói dịch vụ hết hạn: tài khoản chuyển sang chế độ chỉ xem, mọi lệnh ghi bị BE từ chối với 403 SUBSCRIPTION_EXPIRED
export function isSubscriptionExpired(error) {
  return error?.status === 403 && error.response?.data?.code === 'SUBSCRIPTION_EXPIRED'
}

export function ownerErrorMessage(error) {
  const status = error?.status

  if (status === null) return 'Không kết nối được tới máy chủ.'
  if (isSubscriptionExpired(error)) {
    return 'Gói dịch vụ của bạn đã hết hạn nên tài khoản đang ở chế độ chỉ xem. Hãy gia hạn để tiếp tục thay đổi.'
  }
  if (status === 429) return 'Bạn vừa gửi nhiều yêu cầu. Vui lòng chờ rồi thử lại.'
  if (status === 413) return 'Tệp vượt quá dung lượng cho phép.'
  if (status === 503) return 'Dịch vụ tạm thời không sẵn sàng. Vui lòng thử lại sau.'
  const detail = error?.response?.data?.detail
  if ([400, 403, 409].includes(status) && typeof detail === 'string' && /\p{Script=Latin}/u.test(detail) && /[^\x20-\x7e]/.test(detail)) return detail
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.'
  if (status === 400) return 'Thông tin chưa hợp lệ. Kiểm tra lại các ô.'
  if (status === 404) return 'Không tìm thấy dữ liệu. Có thể nó đã bị xoá hoặc đóng.'
  if (status === 409) return 'Dữ liệu vừa được thay đổi ở nơi khác. Hãy tải lại rồi thử lại.'
  return 'Đã xảy ra lỗi, vui lòng thử lại.'
}
