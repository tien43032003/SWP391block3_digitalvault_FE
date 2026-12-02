import { useCallback, useEffect, useState } from 'react'

// Đếm ngược theo mốc thời gian (không trừ từng giây) nên vẫn đúng khi tab bị trình duyệt làm chậm.
// Bắt đầu đếm ngay khi gắn vào; restart() đếm lại từ đầu
export function useCooldown(seconds) {
  const [endAt, setEndAt] = useState(() => Date.now() + seconds * 1000)
  const [now, setNow] = useState(() => Date.now())
  const remaining = Math.max(0, Math.ceil((endAt - now) / 1000))
  const counting = remaining > 0

  // Cập nhật đồng hồ mỗi giây, chỉ trong lúc còn đếm ngược
  useEffect(() => {
    if (!counting) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [counting])

  const restart = useCallback(() => {
    const current = Date.now()
    setNow(current)
    setEndAt(current + seconds * 1000)
  }, [seconds])

  return { remaining, restart }
}
