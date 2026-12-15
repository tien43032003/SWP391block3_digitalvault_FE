// Tính hình vẽ cây chuối theo mức lớn g (0..4, nhận số lẻ để chuyển động) và trạng thái mood (0 xanh, 1 héo, 2 chết)
const GROUND = 318
const HEIGHT = [0, 46, 108, 172, 188]
const LEAF_COUNT = [0, 2, 4, 7, 8]
const LEAF_LENGTH = [0, 62, 108, 158, 164]
const ANGLES = [-52, 48, -18, 24, -78, 74, 4, -36]
const SEGMENTS = 18

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
// Số "ngẫu nhiên" cố định theo i để hình không đổi giữa các lần vẽ
const noise = (i) => {
  const x = Math.sin(i * 127.1) * 43758.5453
  return x - Math.floor(x)
}
const between = (list, g) => {
  const low = Math.floor(g)
  const high = Math.min(4, low + 1)
  return list[low] + (list[high] - list[low]) * (g - low)
}
const mix = (from, to, t) => {
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const target = parts(to)
  return '#' + parts(from).map((v, i) => Math.round(v + (target[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const points = (list) => list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')

// Một tàu lá: phiến lá cong xuống theo trọng lực, mép có vài vết rách, kèm gân chính và gân phụ
function leafShape(baseX, baseY, angle, length, width, droop, seed) {
  const radians = (angle * Math.PI) / 180
  const controlX = baseX + Math.sin(radians) * length * 0.62
  const controlY = baseY - Math.cos(radians) * length * 0.62
  const endX = baseX + Math.sin(radians) * length
  const endY = baseY - Math.cos(radians) * length + droop * length
  const at = (t) => [
    (1 - t) ** 2 * baseX + 2 * (1 - t) * t * controlX + t * t * endX,
    (1 - t) ** 2 * baseY + 2 * (1 - t) * t * controlY + t * t * endY,
  ]
  const left = []
  const right = []
  const middle = []
  let veins = ''

  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS
    const [x, y] = at(t)
    const [x1, y1] = at(Math.max(0, t - 0.01))
    const [x2, y2] = at(Math.min(1, t + 0.01))
    const size = Math.hypot(x2 - x1, y2 - y1) || 1
    const normalX = -(y2 - y1) / size
    const normalY = (x2 - x1) / size
    const half = width * Math.sin(Math.PI * clamp(t * 0.93 + 0.04, 0, 1)) ** 0.75
    const torn = (offset) => (i > 3 && i < SEGMENTS - 2 && noise(seed + i + offset) > 0.82 ? 0.45 : 1)
    left.push([x + normalX * half * torn(0), y + normalY * half * torn(0)])
    right.push([x - normalX * half * torn(40), y - normalY * half * torn(40)])
    middle.push([x, y])
    if (i > 1 && i < SEGMENTS - 1 && i % 2 === 0) {
      const [farX, farY] = at(Math.min(1, t + 0.09))
      for (const side of [1, -1]) {
        veins += `M${x} ${y}Q${x + side * normalX * half * 0.5} ${y + side * normalY * half * 0.5} ${farX + side * normalX * half * 0.86} ${farY + side * normalY * half * 0.86}`
      }
    }
  }

  const reversed = [...right].reverse()
  return {
    blade: `M${points(left)}L${points(reversed)}Z`,
    shade: `M${points(middle)}L${points(reversed)}Z`,
    rib: `M${points(middle)}`,
    veins,
  }
}

export function bananaShapes(g, mood) {
  const grow = clamp(g, 0, 4)
  const wilt = clamp(mood, 0, 1)
  const dead = clamp(mood - 1, 0, 1)
  const tone = (green, dry, brown) => (mood <= 1 ? mix(green, dry, wilt) : mix(dry, brown, dead))
  const height = between(HEIGHT, grow)
  const top = GROUND - height
  const trunkWidth = 5 + height * 0.085
  const count = between(LEAF_COUNT, grow)
  const length = between(LEAF_LENGTH, grow)

  const leaves = []
  for (let i = 0; i < ANGLES.length; i++) {
    const shown = clamp(count - i, 0, 1)
    if (!shown) continue
    const side = Math.sign(ANGLES[i]) || 1
    const angle = ANGLES[i] * (1 + wilt * 0.7) + side * dead * 55
    const size = length * shown * (0.82 + noise(i) * 0.3) * (1 - dead * 0.22)
    const droop = 0.12 + Math.abs(ANGLES[i]) / 420 + wilt * 0.45 + dead * 0.35
    const baseY = top + 8 + (i % 3) * 5
    // 4 lá đầu nằm trước thân, còn lại nằm sau
    leaves.push({ key: i, front: i < 4, baseY, ...leafShape(200, baseY, angle, size, size * (0.2 - wilt * 0.06), droop, i * 13) })
  }

  const rings = []
  for (let y = 306; y > top + 14; y -= 24) rings.push(`M${200 - trunkWidth * 0.8} ${y}q${trunkWidth * 0.8} 7 ${trunkWidth * 1.6} -3`)

  return {
    top,
    seed: grow < 0.35 ? 1 - grow / 0.35 : 0,
    trunk: height < 1 ? null : `M${200 - trunkWidth} 320C${200 - trunkWidth * 0.9} ${320 - height * 0.5} ${200 - trunkWidth * 0.55} ${top + 20} ${200 - trunkWidth * 0.4} ${top}L${200 + trunkWidth * 0.4} ${top}C${200 + trunkWidth * 0.55} ${top + 20} ${200 + trunkWidth * 0.9} ${320 - height * 0.5} ${200 + trunkWidth} 320Z`,
    rings,
    leaves,
    fruit: clamp(grow - 3, 0, 1) * (1 - wilt),
    lean: dead * 9,
    colors: {
      trunkEdge: tone('#4d6b2a', '#6d5d34', '#3f332a'),
      trunkLight: tone('#a9c66a', '#b59d5c', '#7b6552'),
      ring: tone('#3f5a22', '#5a4c2a', '#2f261f'),
      leafTop: tone('#8fcf52', '#c9b255', '#8a6a48'),
      leafBottom: tone('#2f7a2c', '#8c7a33', '#54402f'),
      vein: tone('#d7f29a', '#e8d890', '#b89a78'),
      rib: tone('#c8e07c', '#d0b766', '#8d7458'),
    },
  }
}
