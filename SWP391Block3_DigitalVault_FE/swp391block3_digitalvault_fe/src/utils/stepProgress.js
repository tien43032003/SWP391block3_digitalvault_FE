// Chọn bước đang "đến lượt" khi cuộn: bước cuối cùng đã đi qua giữa màn hình (mặc định là bước đầu).
// tops là vị trí đỉnh của từng bước so với khung nhìn, theo thứ tự từ trên xuống
export function activeStepIndex(tops, viewportHeight) {
  const middle = viewportHeight * 0.5
  let active = 0
  tops.forEach((top, index) => {
    if (top < middle) active = index
  })
  return active
}
