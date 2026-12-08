import { STAGE_NAMES } from './garden'
import './garden.css'

// Góc các tàu lá theo từng giai đoạn
const LEAVES = [[], [-50, 50], [-65, -20, 25, 70], [-75, -45, -10, 25, 55, 80], [-75, -45, -10, 25, 55, 80]]
const TRUNK_HEIGHT = [0, 30, 70, 110, 110]

export default function BananaTree({ stage, wilted, watering }) {
  const top = 200 - TRUNK_HEIGHT[stage]
  const leaf = wilted ? '#a8954f' : '#4f8a3c'
  const length = stage === 1 ? 34 : stage === 2 ? 56 : 74

  return (
    <svg className={watering ? 'lv-garden-tree lv-watering' : 'lv-garden-tree'} viewBox="0 0 240 230" role="img" aria-label={wilted ? `${STAGE_NAMES[stage]} đang héo` : STAGE_NAMES[stage]}>
      <ellipse cx="120" cy="204" rx="86" ry="14" fill="#8a6a45" />
      {stage === 0 ? (
        <ellipse cx="120" cy="196" rx="9" ry="7" fill="#c9a227" />
      ) : (
        <g>
          <rect x="114" y={top} width="12" height={200 - top} rx="6" fill={wilted ? '#96895a' : '#7aa35a'} />
          {LEAVES[stage].map((angle) => (
            // Héo thì lá rũ xuống
            <g key={angle} transform={`translate(120 ${top + 4}) rotate(${wilted ? Math.sign(angle) * (100 + Math.abs(angle) * 0.7) : angle})`}>
              <path d={`M0 0 C -18 ${-length * 0.35} -14 ${-length * 0.85} 0 ${-length} C 14 ${-length * 0.85} 18 ${-length * 0.35} 0 0Z`} fill={leaf} />
              <line x1="0" y1="0" x2="0" y2={-length * 0.9} stroke="#2f5d24" strokeWidth="1.5" opacity="0.5" />
            </g>
          ))}
          {stage === 4 && !wilted && (
            <g fill="#e8c33c" stroke="#b8921f" strokeWidth="1">
              {[0, 1, 2, 3].map((n) => (
                <path key={n} d={`M${128 + n * 6} ${top + 14 + n * 3}q16 8 6 28q-2 -16 -12 -24z`} />
              ))}
            </g>
          )}
        </g>
      )}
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
