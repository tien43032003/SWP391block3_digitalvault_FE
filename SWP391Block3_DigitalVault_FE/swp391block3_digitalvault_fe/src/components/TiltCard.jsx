import { useRef } from 'react'
import { tiltFromPointer, tiltTransform } from '../utils/tilt'

// Thẻ nghiêng 3D nhẹ theo con trỏ chuột. Tắt hẳn khi người dùng chọn giảm chuyển động.
// Ghi thẳng vào style thay vì state để không render lại React ở mỗi lần di chuột
function TiltCard({ as: Tag = 'div', className = '', motionOff = false, max = 6, children, ...rest }) {
  const ref = useRef(null)

  const handleMove = (event) => {
    if (motionOff) return
    const tilt = tiltFromPointer(ref.current.getBoundingClientRect(), event.clientX, event.clientY, max)
    ref.current.style.transform = tiltTransform(tilt)
  }

  const handleLeave = () => {
    ref.current.style.transform = ''
  }

  return (
    <Tag ref={ref} className={className} onMouseMove={handleMove} onMouseLeave={handleLeave} {...rest}>
      {children}
    </Tag>
  )
}

export default TiltCard
