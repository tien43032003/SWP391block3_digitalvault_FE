import { STAGE_NAMES } from './garden'
import './garden.css'

// Góc các tàu lá theo từng giai đoạn
const LEAVES = [[], [-50, 50], [-65, -20, 25, 70], [-75, -45, -10, 25, 55, 80], [-75, -45, -10, 25, 55, 80]]
const TRUNK_HEIGHT = [0, 30, 70, 110, 110]
const LEAF_SCALE = [0, 0.46, 0.76, 1, 1]
const LEAF_PATH = 'M0 0C-18-26-14-63 0-74C14-63 18-26 0 0Z'
const COLORS = {
  green: { leaf: '#4f8a3c', trunk: '#7aa35a' },
  wilted: { leaf: '#a8954f', trunk: '#96895a' },
  dead: { leaf: '#7a5c43', trunk: '#6f6258' },
}

// Vị trí một tàu lá: xoè khi xanh, rũ khi héo, rụng xuống đất khi chết
function leafTransform(angle, index, top, scale, mood) {
  if (mood === 'dead') return `translate(${120 + angle * 0.9}px, ${196 + (index % 3) * 4}px) rotate(${90 * Math.sign(angle)}deg) scale(${scale * 0.55})`
  const turn = mood === 'wilted' ? Math.sign(angle) * (100 + Math.abs(angle) * 0.7) : angle
  return `translate(120px, ${top + 4}px) rotate(${turn}deg) scale(${scale})`
}

function label(stage, mood) {
  if (mood === 'dead') return `${STAGE_NAMES[stage]} đã chết`
  return mood === 'wilted' ? `${STAGE_NAMES[stage]} đang héo` : STAGE_NAMES[stage]
}

export default function BananaTree({ stage, wilted, dead, watering }) {
  const mood = dead ? 'dead' : wilted ? 'wilted' : 'green'
  const color = COLORS[mood]
  const top = 200 - TRUNK_HEIGHT[stage]
  // Luôn vẽ đủ 6 lá để trình duyệt chuyển động mượt giữa các giai đoạn
  const angles = LEAVES[4]

  return (
    <svg className={watering ? 'lv-garden-tree lv-watering' : 'lv-garden-tree'} viewBox="0 0 240 230" role="img" aria-label={label(stage, mood)}>
      <ellipse cx="120" cy="204" rx="86" ry="14" fill="#8a6a45" />
      {stage === 0 && <ellipse className="lv-garden-seed" cx="120" cy="196" rx="9" ry="7" fill="#c9a227" />}
      <g className="lv-garden-plant" style={{ transform: mood === 'dead' ? 'rotate(9deg)' : 'none' }}>
        <rect className="lv-garden-trunk" x="114" width="12" rx="6" style={{ y: top, height: 200 - top, fill: color.trunk }} />
        {angles.map((fallback, index) => {
          const angle = LEAVES[stage][index]
          const scale = angle === undefined ? 0 : LEAF_SCALE[stage]
          return <path key={fallback} className="lv-garden-leaf" d={LEAF_PATH} style={{ transform: leafTransform(angle ?? fallback, index, top, scale, mood), fill: color.leaf }} />
        })}
        {stage === 4 && mood === 'green' && (
          <g className="lv-garden-fruit" fill="#e8c33c" stroke="#b8921f" strokeWidth="1">
            {[0, 1, 2, 3].map((n) => (
              <path key={n} d={`M${128 + n * 6} ${top + 14 + n * 3}q16 8 6 28q-2 -16 -12 -24z`} />
            ))}
          </g>
        )}
      </g>
      {watering && (
        <g className="lv-drops" fill="#4a90d9" aria-hidden="true">
          {[90, 120, 150].map((x) => (
            <path key={x} d={`M${x} 30c6 9 6 14 0 14s-6 -5 0 -14z`} />
          ))}
        </g>
      )}
    </svg>
  )
}
