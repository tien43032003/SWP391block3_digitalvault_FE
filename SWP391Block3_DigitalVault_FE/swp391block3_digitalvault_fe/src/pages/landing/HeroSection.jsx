import { Link } from 'react-router-dom'
import Reveal from '../../components/Reveal'
import { CHAPTERS } from './content'

// Hero phẳng: lời chào và nút kêu gọi bên trái, thẻ "hồ sơ bàn giao" tóm tắt ba bước bên phải
function HeroSection({ motionOff }) {
  return (
    <section className="lv-hero" id="hero" aria-label="Giới thiệu LegacyVault">
      <div className="lv-wrap lv-hero-grid">
        <Reveal motionOff={motionOff}>
          <div className="lv-kicker">Két số thừa kế</div>
          <h1>
            Di sản số của bạn, <em>được giữ kín.</em>
          </h1>
          <p className="lv-hero-lead">
            Bàn giao đúng người, sau khi hồ sơ được xác minh pháp lý. Mọi bước đều có người chịu trách nhiệm và để lại dấu
            vết.
          </p>
          <div className="lv-cta">
            <Link className="lv-btn lv-gold" to="/register">
              Tạo két số miễn phí
            </Link>
            <a className="lv-link" href="#roles">
              Xem vai trò
            </a>
          </div>
        </Reveal>

        <Reveal className="lv-dossier-wrap" motionOff={motionOff}>
          <div className="lv-dossier">
            <div className="lv-dossier-head">
              <b>Hồ sơ bàn giao</b>
              <span>Ba bước chính</span>
            </div>
            <ol className="lv-dossier-list">
              {CHAPTERS.map((chapter, i) => (
                <li key={chapter.title}>
                  <span className="lv-dot" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3>{chapter.title}</h3>
                    <p>{chapter.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="lv-dossier-foot">Mọi bước đều được ghi vào nhật ký hoạt động.</div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export default HeroSection
