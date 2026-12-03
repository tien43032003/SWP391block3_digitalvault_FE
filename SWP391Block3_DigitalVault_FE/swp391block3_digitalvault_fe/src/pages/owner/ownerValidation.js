const MAX_NAME_LENGTH = 100
const MAX_DESCRIPTION_LENGTH = 500

// Kiểm tra form két ở phía FE (giới hạn khớp BE: tên ≤100, mô tả ≤500). Trả về lỗi theo từng ô; rỗng nghĩa là hợp lệ
export function validateVault({ name, description }) {
  const errors = {}
  const trimmed = name.trim()

  if (!trimmed) errors.name = 'Nhập tên két'
  else if (trimmed.length > MAX_NAME_LENGTH) errors.name = 'Tên két tối đa 100 ký tự'

  if ((description ?? '').length > MAX_DESCRIPTION_LENGTH) errors.description = 'Mô tả tối đa 500 ký tự'

  return errors
}
