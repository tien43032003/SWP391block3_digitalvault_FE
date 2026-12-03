import { Link } from 'react-router-dom'
import Reveal from '../../components/Reveal'

// Lời kêu gọi cuối trang
function FinalCta({ motionOff }) {
  return (
    <section className="lv-last lv-dark">
      <Reveal className="lv-wrap" motionOff={motionOff}>
        <h2>Bắt đầu bảo vệ di sản số của bạn</h2>
        <div className="lv-cta lv-cta-center">
          <Link className="lv-btn lv-gold" to="/register">
            Tạo két số miễn phí
          </Link>
          <Link className="lv-btn" to="/login">
            Đăng nhập
          </Link>
        </div>
      </Reveal>
    </section>
  )
}

export default FinalCta
