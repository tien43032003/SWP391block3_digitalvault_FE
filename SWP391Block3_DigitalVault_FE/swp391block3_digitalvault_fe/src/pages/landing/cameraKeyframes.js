import { clamp } from '../../utils/scrollMath'

// Các mốc máy ảnh theo tiến độ cuộn của hero (0..1).
// position: vị trí máy ảnh, target: điểm nhìn tới, doorRotationY: góc xoay cửa két quanh trục Y
export const KEYFRAMES = [
  { p: 0, position: [-2.6, 0, 16.5], target: [-2.6, 0, 0], doorRotationY: -0.25 },
  { p: 0.28, position: [-2.0, 0.1, 6.4], target: [-2.0, 0.1, 0.5], doorRotationY: -0.12 },
  { p: 0.55, position: [-0.6, 0.9, 3.4], target: [-0.6, 0.9, 0.3], doorRotationY: -0.45 },
  { p: 0.8, position: [-2.3, 0.3, 8.0], target: [-2.3, 0, 0], doorRotationY: 0.7 },
  { p: 1, position: [-2.4, 0, 15], target: [-2.4, 0, 0], doorRotationY: -0.2 },
]

function smoothstep(t) {
  return t * t * (3 - 2 * t)
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function pick(keyframe) {
  return {
    position: keyframe.position,
    target: keyframe.target,
    doorRotationY: keyframe.doorRotationY,
  }
}

// Nội suy mượt giữa hai mốc kề nhau tại tiến độ p
export function sampleCamera(p) {
  const last = KEYFRAMES[KEYFRAMES.length - 1]
  if (p <= 0) return pick(KEYFRAMES[0])
  if (p >= 1) return pick(last)

  let i = 0
  while (i < KEYFRAMES.length - 2 && p > KEYFRAMES[i + 1].p) i++
  const from = KEYFRAMES[i]
  const to = KEYFRAMES[i + 1]
  const t = smoothstep(clamp((p - from.p) / (to.p - from.p), 0, 1))

  return {
    position: from.position.map((v, n) => lerp(v, to.position[n], t)),
    target: from.target.map((v, n) => lerp(v, to.target[n], t)),
    doorRotationY: lerp(from.doorRotationY, to.doorRotationY, t),
  }
}

// Màn hình dọc (điện thoại): đưa két vào giữa, đẩy lên trên để chừa chỗ cho chữ, và lùi máy ảnh ra xa
export function fitToViewport(sample, aspect) {
  if (aspect >= 1) return sample
  const pullBack = 1 + (1 / aspect - 1) * 0.55
  const lift = -2.1
  return {
    position: [0, sample.position[1] + lift, sample.position[2] * pullBack],
    target: [0, sample.target[1] + lift, sample.target[2]],
    doorRotationY: sample.doorRotationY,
  }
}
