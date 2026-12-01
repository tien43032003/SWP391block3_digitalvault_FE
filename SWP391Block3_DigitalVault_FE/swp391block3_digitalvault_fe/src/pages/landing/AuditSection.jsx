import Reveal from '../../components/Reveal'
import { AUDIT_LOGS } from './content'

// Dải toàn chiều rộng giới thiệu nhật ký thao tác; các dòng nhật ký chỉ là ví dụ minh hoạ
function AuditSection({ motionOff }) {
  return (
    <section className="lv-band" id="audit">
      <svg className="lv-rings" viewBox="0 0 400 400" fill="none" stroke="#E2C29A" aria-hidden="true">
        <g strokeWidth=".6">
          <circle cx="200" cy="200" r="60" />
          <circle cx="200" cy="200" r="100" />
          <circle cx="200" cy="200" r="140" strokeDasharray="2 8" />
          <circle cx="200" cy="200" r="180" />
        </g>
      </svg>
      <div className="lv-wrap lv-band-grid">
        <Reveal motionOff={motionOff}>
          <div className="lv-kicker">Minh bạch</div>
          <h2>Mọi thao tác quan trọng đều được ghi lại.</h2>
          <p>
            Nhật ký ghi rõ kết quả thành công, thất bại hay bị từ chối, để mỗi bên liên quan có thể tra cứu và đối chiếu khi
            cần.
          </p>
          <a className="lv-link" href="#faq">
            Tìm hiểu thêm
          </a>
        </Reveal>
        <Reveal motionOff={motionOff}>
          <p className="lv-eg">Ví dụ minh hoạ</p>
          <ul className="lv-logs">
            {AUDIT_LOGS.map((log) => (
              <li key={log.action} className="lv-log">
                {log.action}
                <em className={log.result === 'Denied' ? 'lv-deny' : undefined}>{log.result}</em>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

export default AuditSection
