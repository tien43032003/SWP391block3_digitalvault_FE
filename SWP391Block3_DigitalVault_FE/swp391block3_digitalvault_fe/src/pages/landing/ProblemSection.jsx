import Reveal from '../../components/Reveal'
import { PROBLEMS } from './content'

// Nêu vấn đề mà sản phẩm giải quyết, không dùng số liệu thống kê khi chưa có nguồn xác thực
function ProblemSection({ motionOff }) {
  return (
    <section className="lv-problem" id="problem">
      <div className="lv-wrap">
        <Reveal className="lv-head" motionOff={motionOff}>
          <div className="lv-kicker">Vấn đề</div>
          <h2>Vì sao cần DigitalVault</h2>
          <p>Khi chủ sở hữu mất khả năng truy cập, người thân thường gặp ba trở ngại.</p>
        </Reveal>
        <ul className="lv-problems">
          {PROBLEMS.map((problem) => (
            <Reveal as="li" key={problem.title} className="lv-card" motionOff={motionOff}>
              <h3>{problem.title}</h3>
              <p>{problem.text}</p>
            </Reveal>
          ))}
        </ul>
        <Reveal className="lv-note" motionOff={motionOff}>
          <p>
            Đưa mật khẩu cho người thân khi còn sống thì lộ ngay và không truy vết được. Di chúc giấy thì không kiểm soát
            được khi nào, ai được mở.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

export default ProblemSection
