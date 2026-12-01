import { useEffect, useRef, useState } from 'react'

// Khối nội dung hiện dần khi cuộn tới. Không có IntersectionObserver hoặc đang tắt chuyển động thì hiện ngay
function Reveal({ as: Tag = 'div', className = '', motionOff = false, children, ...rest }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (motionOff || seen) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setSeen(true)
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [motionOff, seen])

  const visible = seen || motionOff
  return (
    <Tag ref={ref} className={`${className} lv-reveal${visible ? ' lv-in' : ''}`.trim()} {...rest}>
      {children}
    </Tag>
  )
}

export default Reveal
