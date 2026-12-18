import { Link } from 'react-router-dom'
import Reveal from '../../components/Reveal'
import { HERO_STEPS } from './content'

// Hero phẳng: lời chào và nút kêu gọi bên trái, thẻ "hồ sơ bàn giao" minh hoạ bên phải
function HeroSection({ motionOff }) {
  return (
    <section className="lv-hero" id="hero" aria-label="Giới thiệu DigitalVault">
      <div className="lv-wrap lv-hero-grid">
        <Reveal motionOff={motionOff}>
          <div className="lv-kicker">Bàn giao di sản số</div>
          <h1>
            Lưu giữ hôm nay,
            <br />
            trao đúng người
            <br />
            khi cần.
          </h1>
          <p className="lv-hero-lead">
            Tập trung tài sản số, chỉ định người thừa kế và quy trình bàn giao được xác minh nhiều lớp, để việc cuối cùng
            của bạn được thực hiện đúng ý.
          </p>
          <div className="lv-cta">
            <Link className="lv-btn lv-gold" to="/register">
              Tạo két số miễn phí
            </Link>
            <a className="lv-btn" href="#lifecycle">
              Xem quy trình
            </a>
          </div>
        </Reveal>

        <Reveal className="lv-dossier-wrap" motionOff={motionOff}>
          <div className="lv-dossier">
            <div className="lv-dossier-head">
              <b>Hồ sơ bàn giao</b>
              <span>Minh hoạ</span>
            </div>
            <ol className="lv-dossier-list">
              {HERO_STEPS.map((step, i) => (
                <li key={step.title} className={`lv-step-${step.state}`}>
                  <span className="lv-dot" aria-hidden="true">
                    {step.state === 'done' ? '✓' : i + 1}
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                  <span className="lv-status" data-testid="step-status">
                    {step.status}
                  </span>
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
