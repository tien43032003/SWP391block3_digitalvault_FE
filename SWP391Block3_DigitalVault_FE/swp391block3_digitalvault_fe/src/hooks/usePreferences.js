import { useCallback, useEffect, useState } from 'react'

const MOTION_KEY = 'lv-motion-off'
const CONTRAST_KEY = 'lv-contrast-high'

// localStorage có thể bị chặn (chế độ riêng tư...) nên luôn bọc try/catch
function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeFlag(key, value) {
  try {
    localStorage.setItem(key, value ? '1' : '0')
  } catch {
    // Bỏ qua: không lưu được thì lần sau dùng lại giá trị mặc định
  }
}

function systemPrefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Tuỳ chọn trợ năng của người dùng: giảm chuyển động và tăng tương phản.
// Giá trị được lưu lại và phản ánh ra thuộc tính data-motion, data-contrast của thẻ <html> để CSS dùng
export function usePreferences() {
  const [motionOff, setMotionOff] = useState(() => readFlag(MOTION_KEY) || systemPrefersReducedMotion())
  const [highContrast, setHighContrast] = useState(() => readFlag(CONTRAST_KEY))

  useEffect(() => {
    document.documentElement.dataset.motion = motionOff ? 'off' : 'on'
  }, [motionOff])

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? 'high' : 'normal'
  }, [highContrast])

  const toggleMotion = useCallback(() => {
    const next = !motionOff
    setMotionOff(next)
    writeFlag(MOTION_KEY, next)
  }, [motionOff])

  const toggleContrast = useCallback(() => {
    const next = !highContrast
    setHighContrast(next)
    writeFlag(CONTRAST_KEY, next)
  }, [highContrast])

  return { motionOff, highContrast, toggleMotion, toggleContrast }
}
