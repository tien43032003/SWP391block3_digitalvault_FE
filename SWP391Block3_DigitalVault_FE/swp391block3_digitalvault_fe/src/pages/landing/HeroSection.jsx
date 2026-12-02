import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { activeIndex, captionOpacity, heroProgress } from '../../utils/scrollMath'
import { CHAPTERS, INTRO_WINDOW } from './content'

// Cảnh 3D chỉ tải khi cần để các trang khác không phải mang theo thư viện three
const VaultCanvas = lazy(() => import('./VaultCanvas'))

const WINDOWS = [INTRO_WINDOW, ...CHAPTERS.map((chapter) => chapter.window)]

function captionStyle(opacity) {
  return { opacity, transform: `translateY(${(1 - opacity) * 24}px)` }
}

// Khối hero "ghim" cố định: cuộn trang thì máy ảnh 3D tiến sâu vào két và các chương chữ lần lượt hiện ra
function HeroSection({ motionOff }) {
  const trackRef = useRef(null)
  const progressRef = useRef(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const update = () => {
      // React gỡ ref trước khi chạy cleanup, nên sự kiện cuộn đến lúc chuyển trang có thể gặp ref rỗng
      if (!trackRef.current) return
      const rect = trackRef.current.getBoundingClientRect()
      const next = heroProgress(rect.top, rect.height, window.innerHeight)
      progressRef.current = next
      setProgress(next)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const opacities = WINDOWS.map((window_) => captionOpacity(progress, window_))
  const active = activeIndex(opacities)
  const [introOpacity, ...chapterOpacities] = opacities

  return (
    <section className="lv-track" id="hero" ref={trackRef} aria-label="Giới thiệu LegacyVault">
      <div className="lv-sticky">
        <Suspense fallback={<div className="lv-gl-fallback" aria-hidden="true" />}>
          <VaultCanvas progressRef={progressRef} motionOff={motionOff} />
        </Suspense>
        <div className="lv-vig" />

        <div className={`lv-cap${introOpacity > 0.5 ? ' lv-on' : ''}`} style={captionStyle(introOpacity)}>
          <div className="lv-kicker">Két số thừa kế</div>
          <h1>
            Di sản số của bạn, <em>được giữ kín.</em>
          </h1>
          <p>Bàn giao đúng người, sau khi hồ sơ được xác minh pháp lý. Mọi bước đều có người chịu trách nhiệm và để lại dấu vết.</p>
          <div className="lv-cta">
            <Link className="lv-btn lv-gold" to="/register">
              Tạo két số miễn phí
            </Link>
            <a className="lv-link" href="#roles">
              Xem vai trò
            </a>
          </div>
        </div>

        {CHAPTERS.map((chapter, i) => (
          <div
            key={chapter.title}
            className={`lv-cap${chapterOpacities[i] > 0.5 ? ' lv-on' : ''}`}
            style={captionStyle(chapterOpacities[i])}
          >
            <span className="lv-num">{chapter.number}</span>
            <h2>{chapter.title}</h2>
            <p>{chapter.text}</p>
          </div>
        ))}

        <div className="lv-rail" aria-hidden="true">
          {WINDOWS.map((_, i) => (
            <i key={i} className={i === active ? 'lv-on' : undefined} />
          ))}
        </div>
        <div className="lv-hint" style={{ opacity: progress < 0.04 ? 1 : 0 }}>
          Cuộn để khám phá
        </div>
      </div>
    </section>
  )
}

export default HeroSection
