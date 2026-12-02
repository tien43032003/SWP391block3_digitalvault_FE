function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

// Góc nghiêng (độ) của thẻ theo vị trí con trỏ: chạm mép thì nghiêng tối đa max, ở tâm thì không nghiêng.
// "+ 0" để tránh kết quả -0 khi con trỏ ở đúng tâm
export function tiltFromPointer(rect, x, y, max) {
  if (!rect.width || !rect.height) return { rotateX: 0, rotateY: 0 }
  const px = clamp(((x - rect.left) / rect.width - 0.5) * 2, -1, 1)
  const py = clamp(((y - rect.top) / rect.height - 0.5) * 2, -1, 1)
  return { rotateX: -py * max + 0, rotateY: px * max + 0 }
}

export function tiltTransform({ rotateX, rotateY }) {
  return `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
}
