import { relationshipLabel } from './relationships'

export function usesAllocation(items = [], env = import.meta.env) {
  if (env.VITE_BENEFICIARY_MODE === 'allocation') return true
  if (env.VITE_BENEFICIARY_MODE === 'relationship') return false
  if (items.some((item) => Object.hasOwn(item, 'relationship'))) return false
  if (items.some((item) => Number.isFinite(item.allocation))) return true

  // The URL from the supplied Swagger uses percentages. Render uses relationships.
  return [env.VITE_API_BASE_URL, env.VITE_PROXY_TARGET].some((value) =>
    value && URL.canParse(value) && new URL(value).hostname === 'vault-owner-be.huydevops.id.vn',
  )
}

export function beneficiaryLabel(item, allocationMode) {
  if (allocationMode && Number.isFinite(item.allocation)) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(item.allocation) + '%'
  }
  return item.relationship ? relationshipLabel(item.relationship) : 'Chưa có quan hệ'
}

export function validAllocation(value, available) {
  const amount = Number(value)
  return /^\d+(?:\.\d{1,2})?$/.test(String(value)) && amount >= 0.01 && amount <= available
}
