import { relationshipLabel } from './relationships'

// Nhãn hiển thị của người đồng sở hữu: chỉ theo quan hệ
export function beneficiaryLabel(item) {
  return item.relationship ? relationshipLabel(item.relationship) : 'Chưa có quan hệ'
}
