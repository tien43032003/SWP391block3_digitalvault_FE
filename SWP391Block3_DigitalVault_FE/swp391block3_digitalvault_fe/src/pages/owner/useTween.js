import { useEffect, useRef, useState } from 'react'

const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

// Giá trị tiến dần tới target theo từng khung hình; người dùng tắt chuyển động thì nhảy thẳng
export function useTween(target) {
  const [value, setValue] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    if (current.current === target) return undefined
    let frame
    let then
    const step = (now) => {
      const seconds = then === undefined ? 0.016 : Math.min(0.05, (now - then) / 1000)
      then = now
      const next = current.current + (target - current.current) * Math.min(1, seconds * 2.6)
      current.current = reducedMotion() || Math.abs(target - next) < 0.01 ? target : next
      setValue(current.current)
      if (current.current !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return value
}
