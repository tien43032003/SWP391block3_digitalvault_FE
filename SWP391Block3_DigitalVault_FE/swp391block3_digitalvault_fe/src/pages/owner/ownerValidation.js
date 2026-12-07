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

const MAX_ASSET_NAME_LENGTH = 100
const MAX_ASSET_TYPE_LENGTH = 50
const MAX_ASSET_DESCRIPTION_LENGTH = 4000
// BE lưu loại tài sản dạng varchar nên chỉ nhận ký tự ASCII in được
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/

// Kiểm tra form tài sản (khớp BE: tên ≤100, loại ≤50 và chỉ ASCII, mô tả ≤4000, bắt buộc chọn két)
export function validateAsset({ vaultId, name, type, description }) {
  const errors = {}
  const trimmedName = name.trim()
  const trimmedType = type.trim()

  if (!vaultId) errors.vaultId = 'Chọn két chứa tài sản'

  if (!trimmedName) errors.name = 'Nhập tên tài sản'
  else if (trimmedName.length > MAX_ASSET_NAME_LENGTH) errors.name = 'Tên tài sản tối đa 100 ký tự'

  if (!trimmedType) errors.type = 'Nhập loại tài sản'
  else if (trimmedType.length > MAX_ASSET_TYPE_LENGTH) errors.type = 'Loại tài sản tối đa 50 ký tự'
  else if (!PRINTABLE_ASCII.test(trimmedType)) errors.type = 'Loại tài sản chỉ dùng chữ không dấu, số và ký hiệu thường'

  if ((description ?? '').length > MAX_ASSET_DESCRIPTION_LENGTH) errors.description = 'Mô tả tối đa 4000 ký tự'

  return errors
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Đổi chuỗi người dùng nhập (chấp nhận dấu phẩy thập phân) thành số
export function parseAllocation(value) {
  return Number(String(value).trim().replace(',', '.'))
}

// Kiểm tra tỷ lệ phân bổ; max là phần trăm còn được phân bổ. Trả về chuỗi rỗng nếu hợp lệ
export function validateAllocation(value, max) {
  const text = String(value).trim().replace(',', '.')
  if (!text) return 'Nhập tỷ lệ phần trăm'
  const number = Number(text)
  if (!(number > 0)) return 'Tỷ lệ phải là số lớn hơn 0'
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Tỷ lệ tối đa 2 chữ số thập phân'
  if (number > max) return `Chỉ còn phân bổ được tối đa ${max}%`
  return ''
}

// Kiểm tra form gán người thụ hưởng (email ≤150 theo BE)
export function validateBeneficiary({ email, allocation }, max) {
  const errors = {}
  const trimmed = email.trim()

  if (!trimmed) errors.email = 'Nhập email người thụ hưởng'
  else if (trimmed.length > 150 || !EMAIL_PATTERN.test(trimmed)) errors.email = 'Email chưa đúng định dạng'

  const allocationError = validateAllocation(allocation, max)
  if (allocationError) errors.allocation = allocationError

  return errors
}
