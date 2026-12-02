import { useOutletContext } from 'react-router-dom'

// Trang đọc tuỳ chọn do layout cấp. Khi trang được dựng riêng (không qua layout) thì dùng giá trị mặc định
export function useLayoutContext() {
  return useOutletContext() ?? { motionOff: false }
}
