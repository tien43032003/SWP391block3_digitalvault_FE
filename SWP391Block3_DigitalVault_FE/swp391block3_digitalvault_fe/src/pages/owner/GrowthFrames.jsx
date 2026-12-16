import { useEffect, useState } from 'react'
import BananaTree from './BananaTree'
import { FRAMES } from './garden'

const LOOP_MS = 2400

// Mỗi khung lặp lại cảnh cây lớn từ giai đoạn trước lên giai đoạn của mình (hoặc từ xanh sang héo/chết)
function Frame({ frame, index, selected, current, onSelect }) {
  const [grown, setGrown] = useState(true)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = setInterval(() => setGrown((value) => !value), LOOP_MS + index * 120)
    return () => clearInterval(timer)
  }, [index])

  const stage = frame.wilted ? frame.stage : grown ? frame.stage : Math.max(0, frame.stage - 1)

  return (
    <button type="button" className={`lv-frame ${current ? 'lv-current' : ''}`} aria-pressed={selected} aria-label={`Xem giai đoạn ${frame.name}`} onClick={onSelect}>
      <span className="lv-frame-mark" aria-hidden="true">{frame.mark}</span>
      <BananaTree decorative className="lv-frame-art" stage={stage} wilted={frame.wilted && grown} dead={frame.dead && grown} />
      <b>{frame.name}</b>
      <small>{frame.note}</small>
    </button>
  )
}

export default function GrowthFrames({ selected, current, onSelect }) {
  return (
    <section className="lv-work-panel">
      <h2>Quá trình lớn lên</h2>
      <div className="lv-frames">
        {FRAMES.map((frame, index) => (
          <Frame key={frame.name} frame={frame} index={index} selected={selected === index} current={current === index} onSelect={() => onSelect(index)} />
        ))}
      </div>
    </section>
  )
}
