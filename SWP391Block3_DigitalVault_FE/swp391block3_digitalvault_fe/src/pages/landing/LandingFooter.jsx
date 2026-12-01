import { Link } from 'react-router-dom'
import { DISCLAIMER, FOOTER_COLUMNS } from './content'

// Công tắc bật/tắt dùng chung cho các tuỳ chọn trợ năng
function Switch({ label, checked, onToggle }) {
  return (
    <button type="button" className="lv-tg" role="switch" aria-checked={checked} onClick={onToggle}>
      <span className="lv-sw" aria-hidden="true" />
      {label}
    </button>
  )
}

// Liên kết bắt đầu bằng "/" là route của ứng dụng, còn lại là neo trong trang hoặc chỗ giữ chỗ
function FooterLink({ href, children }) {
  return href.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a>
}

function LandingFooter({ motionOff, highContrast, onToggleMotion, onToggleContrast }) {
  return (
    <footer className="lv-footer">
      <div className="lv-wrap">
        <div className="lv-fgrid">
          <div>
            <a className="lv-logo" href="#hero">
              <i aria-hidden="true" />
              LegacyVault
            </a>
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
          <span>&copy; 2026 LegacyVault. Bảo lưu mọi quyền.</span>
          <div className="lv-toggles">
            <Switch label="Giảm chuyển động" checked={motionOff} onToggle={onToggleMotion} />
            <Switch label="Tăng tương phản" checked={highContrast} onToggle={onToggleContrast} />
          </div>
        </div>
      </div>
    </footer>
  )
}

export default LandingFooter
