import { useId } from 'react'
import { bananaShapes } from './bananaShapes'
import { STAGE_NAMES } from './garden'
import { useTween } from './useTween'
import './garden.css'

function label(stage, mood) {
  if (mood === 2) return `${STAGE_NAMES[stage]} đã chết`
  return mood === 1 ? `${STAGE_NAMES[stage]} đang héo` : STAGE_NAMES[stage]
}

function Leaf({ leaf, colors, fill }) {
  return (
    <g className="lv-garden-leaf" style={{ transformOrigin: `200px ${leaf.baseY}px`, animationDelay: `${-leaf.key * 0.7}s` }}>
      <path d={leaf.blade} fill={fill} />
      <path d={leaf.shade} fill="#000" opacity=".13" />
      <path d={leaf.veins} stroke={colors.vein} strokeWidth=".7" opacity=".35" fill="none" />
      <path d={leaf.rib} stroke={colors.rib} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Fruit({ top, size }) {
  return (
    <g transform={`translate(212 ${top + 22}) scale(${size})`}>
      <path d="M-8-12Q22-6 24 40" stroke="#5a7a30" strokeWidth="5" fill="none" />
      {[0, 1, 2, 3].map((row) => [-2, -1, 0, 1, 2].map((j) => (
        <path key={`${row}-${j}`} d={`M${22 + j * 5} ${4 + row * 13 + Math.abs(j) * 2}q${j * 6 + 9} 5 ${j * 4 + 5} ${19 - row}q-6-3-9-17z`} fill={row % 2 ? '#f2c230' : '#ffd84a'} stroke="#b7861a" strokeWidth=".8" />
      )))}
      <path d="M24 56q14 18 0 34q-14-16 0-34z" fill="#8e2f52" />
    </g>
  )
}

// decorative: hình trang trí (khung giai đoạn), trình đọc màn hình bỏ qua. scenery: nền vẽ phía sau cây
export default function BananaTree({ stage, wilted, dead, watering, scenery, decorative, viewBox = '10 -10 380 350', className = '' }) {
  const mood = dead ? 2 : wilted ? 1 : 0
  const shapes = bananaShapes(useTween(stage), useTween(mood))
  const { colors } = shapes
  const id = 'banana' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const fill = `url(#${id}-leaf)`
  const accessible = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label(stage, mood) }

  return (
    <svg className={`lv-garden-tree ${mood ? 'lv-still' : ''} ${className}`} viewBox={viewBox} preserveAspectRatio="xMidYMax meet" {...accessible}>
      <defs>
        <linearGradient id={`${id}-trunk`} x1="0" x2="1">
          <stop offset="0" stopColor={colors.trunkEdge} />
          <stop offset=".45" stopColor={colors.trunkLight} />
          <stop offset="1" stopColor={colors.trunkEdge} />
        </linearGradient>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.leafTop} />
          <stop offset="1" stopColor={colors.leafBottom} />
        </linearGradient>
      </defs>
      {scenery}
      <ellipse cx="200" cy="322" rx="92" ry="17" fill="#6d4626" />
      <ellipse cx="200" cy="316" rx="76" ry="11" fill="#8d5f38" />
      {shapes.seed > 0 && (
        <g opacity={shapes.seed}>
          <ellipse cx="200" cy="312" rx="13" ry="10" fill="#6b4423" />
          <ellipse cx="196" cy="309" rx="5" ry="3" fill="#a9763f" />
          <path d="M200 303q2-9 10-11" stroke="#8fcf52" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {shapes.trunk && (
        <g transform={`rotate(${shapes.lean} 200 320)`}>
          {shapes.leaves.filter((leaf) => !leaf.front).map((leaf) => <Leaf key={leaf.key} leaf={leaf} colors={colors} fill={fill} />)}
          <path d={shapes.trunk} fill={`url(#${id}-trunk)`} />
          {shapes.rings.map((ring) => <path key={ring} d={ring} stroke={colors.ring} strokeWidth="1.4" fill="none" opacity=".55" />)}
          {shapes.leaves.filter((leaf) => leaf.front).map((leaf) => <Leaf key={leaf.key} leaf={leaf} colors={colors} fill={fill} />)}
          {shapes.fruit > 0 && <Fruit top={shapes.top} size={shapes.fruit} />}
        </g>
      )}
      {watering && (
        <g className="lv-drops" fill="#57b6ff" aria-hidden="true">
          {[130, 158, 186, 214, 242, 270].map((x, i) => (
            <path key={x} style={{ animationDelay: `${-i * 0.23}s` }} d={`M${x} 40q5 8 0 12q-5-4 0-12z`} />
          ))}
        </g>
      )}
    </svg>
  )
}
