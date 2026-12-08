import { useEffect, useState } from 'react'
import * as ownerApi from '../../api/ownerApi'

// Khớp dữ liệu mẫu của bảng ASSET_TYPES; dùng khi BE chưa trả được danh sách
export const DEFAULT_ASSET_TYPES = [
  { code: 'SafeCode', name: 'Mật khẩu két sắt' },
  { code: 'DigitalKey', name: 'Khóa số' },
  { code: 'SocialAccount', name: 'Tài khoản mạng xã hội' },
  { code: 'Photo', name: 'Hình ảnh' },
  { code: 'Diary', name: 'Nhật ký' },
  { code: 'Will', name: 'Di chúc' },
  { code: 'Memento', name: 'Kỷ vật tinh thần' },
]

export function useAssetTypes() {
  const [types, setTypes] = useState(DEFAULT_ASSET_TYPES)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => ownerApi.listAssetTypes())
      .then((list) => {
        if (active && list?.length) setTypes(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return types
}

export const typeLabel = (types, code) => types.find((type) => type.code === code)?.name ?? code
