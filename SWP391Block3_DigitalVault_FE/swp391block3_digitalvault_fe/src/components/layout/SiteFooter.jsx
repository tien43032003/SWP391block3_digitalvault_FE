import { Link } from 'react-router-dom'
import { DISCLAIMER, FOOTER_COLUMNS } from './siteContent'

// Công tắc bật/tắt dùng chung cho các tuỳ chọn trợ năng
function Switch({ label, checked, onToggle }) {
  return (
    <button type="button" className="lv-tg" role="switch" aria-checked={checked} onClick={onToggle}>
      <span className="lv-sw" aria-hidden="true" />
      {label}
    </button>
  )
}

// Route của ứng dụng (/login...) đi qua router; neo (/#faq) và chỗ giữ chỗ (#) dùng thẻ <a> thường
function FooterLink({ href, children }) {
  const isAppRoute = href.startsWith('/') && !href.includes('#')
  return isAppRoute ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a>
}

function SiteFooter({ motionOff, highContrast, onToggleMotion, onToggleContrast }) {
  return (
    <footer className="lv-footer lv-dark">
      <div className="lv-wrap">
        <div className="lv-fcta">
          <h3>Sẵn sàng lưu giữ những điều quan trọng nhất?</h3>
          <div className="lv-cta">
            <Link className="lv-btn lv-gold" to="/register">
              Tạo két số
            </Link>
            <a className="lv-btn" href="/#lifecycle">
              Xem quy trình
            </a>
          </div>
        </div>
        <div className="lv-fgrid">
          <div>
            <Link className="lv-logo" to="/">
              <i aria-hidden="true" />
              DigitalVault
            </Link>
            <p className="lv-fabout">Nền tảng lưu trữ và bàn giao di sản số có xác minh pháp lý. Dự án học tập môn SWP391.</p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h4>{column.title}</h4>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink href={link.href}>{link.label}</FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="lv-disclaimer">{DISCLAIMER}</p>
        <div className="lv-fbot">
          <span>&copy; 2026 DigitalVault. Bảo lưu mọi quyền.</span>
          <div className="lv-toggles">
            <Switch label="Giảm chuyển động" checked={motionOff} onToggle={onToggleMotion} />
            <Switch label="Tăng tương phản" checked={highContrast} onToggle={onToggleContrast} />
          </div>
        </div>
      </div>
    </footer>
  )
}

export default SiteFooter
