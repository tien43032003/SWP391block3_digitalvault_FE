import { useEffect, useRef, useState } from 'react'
import Reveal from '../../components/Reveal'
import { activeStepIndex } from '../../utils/stepProgress'
import { LIFECYCLE } from './content'

// Khối tối trình bày vòng đời hồ sơ bàn giao: số bước lớn bên trái đổi theo bước đang cuộn tới
function LifecycleSection({ motionOff }) {
  const listRef = useRef(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const update = () => {
      // React gỡ ref trước khi chạy cleanup, nên sự kiện cuộn đến lúc chuyển trang có thể gặp ref rỗng
      if (!listRef.current) return
      const tops = [...listRef.current.children].map((item) => item.getBoundingClientRect().top)
      setActive(activeStepIndex(tops, window.innerHeight))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const total = LIFECYCLE.length
  const pad = (value) => String(value).padStart(2, '0')

  return (
    <section className="lv-process lv-dark" id="lifecycle">
      <div className="lv-wrap lv-process-grid">
        <div className="lv-process-left">
          <Reveal motionOff={motionOff}>
            <div className="lv-kicker">Vòng đời hồ sơ</div>
            <h2>Mỗi hồ sơ bàn giao đều có người chịu trách nhiệm và để lại dấu vết.</h2>
            <a className="lv-link" href="#faq">
              Xem câu hỏi thường gặp
            </a>
          </Reveal>
          <p className="lv-bignum" aria-hidden="true">
            {pad(active + 1)}
            <small>/ {pad(total)}</small>
          </p>
          <div className="lv-pbar" aria-hidden="true">
            <i style={{ width: `${((active + 1) / total) * 100}%` }} />
          </div>
        </div>
        <ol className="lv-timeline" ref={listRef}>
          {LIFECYCLE.map((state, i) => (
            <Reveal as="li" key={state.title} className={`lv-st${i === active ? '' : ' lv-dim'}`} motionOff={motionOff}>
              <em>{pad(i + 1)}</em>
              <div>
                <b>{state.title}</b>
                <span>{state.text}</span>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default LifecycleSection
