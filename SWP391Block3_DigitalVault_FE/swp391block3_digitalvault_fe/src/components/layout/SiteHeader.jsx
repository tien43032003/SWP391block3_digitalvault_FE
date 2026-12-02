import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { NAV_LINKS } from './siteContent'

// Thanh đầu trang dùng chung: menu bên trái, logo ở giữa, nút tài khoản bên phải
function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [solid, setSolid] = useState(false)

  // Khi cuộn xuống thì nền thanh đầu trang chuyển từ trong suốt sang mờ đặc
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`lv-header${solid ? ' lv-solid' : ''}`}>
      <div className="lv-wrap lv-bar">
        <div className="lv-bar-left">
          <button
            type="button"
            className="lv-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="lv-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <nav id="lv-nav" className={`lv-nav${menuOpen ? ' lv-open' : ''}`} aria-label="Điều hướng chính">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <Link className="lv-logo" to="/" aria-label="LegacyVault, về trang chủ">
          <i aria-hidden="true" />
          LegacyVault
        </Link>

        <div className="lv-acts">
          <Link className="lv-btn lv-ghost" to="/login">
            Đăng nhập
          </Link>
          <Link className="lv-btn lv-gold" to="/register">
            Tạo két số
          </Link>
        </div>
      </div>
    </header>
  )
}

export default SiteHeader
