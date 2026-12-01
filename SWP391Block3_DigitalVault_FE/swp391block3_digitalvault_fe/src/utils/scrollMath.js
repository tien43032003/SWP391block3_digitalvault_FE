// Các hàm toán thuần phục vụ hiệu ứng cuộn, tách riêng khỏi React để dễ kiểm thử

// Giới hạn giá trị trong khoảng [min, max]
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

// Tiến độ cuộn của một khối "ghim" (sticky), trong khoảng 0..1.
// top: vị trí đỉnh khối so với khung nhìn, height: chiều cao khối, viewportHeight: chiều cao khung nhìn
export function heroProgress(top, height, viewportHeight) {
  const range = height - viewportHeight
  if (range <= 0) return 0
  return clamp(-top / range, 0, 1)
}

// Độ mờ của một chương chữ: hiện dần ở đầu cửa sổ [start, end] và mờ dần ở cuối
export function captionOpacity(progress, [start, end], fade = 0.04) {
  return clamp((progress - start) / fade, 0, 1) * clamp((end - progress) / fade, 0, 1)
}

// Vị trí chương đang rõ nhất, hoặc -1 nếu tất cả đều ẩn
export function activeIndex(opacities) {
  let best = 0
  let index = -1
  opacities.forEach((opacity, i) => {
    if (opacity > best) {
      best = opacity
      index = i
    }
  })
  return index
}
