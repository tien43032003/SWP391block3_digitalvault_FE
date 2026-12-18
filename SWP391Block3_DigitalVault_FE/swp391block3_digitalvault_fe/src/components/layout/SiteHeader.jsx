import { useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../../contexts/authContextValue'
import { homeForRoles } from '../../utils/roleRoutes'
import { NAV_LINKS, SOLUTION_LINKS, TAGLINE, UTILITY_LINKS } from './siteContent'

// Thanh đầu trang dùng chung: menu bên trái, logo ở giữa, nút tài khoản bên phải.
// Đọc AuthContext trực tiếp (không dùng useAuth) để vẫn dựng được ở nơi chưa có AuthProvider
function SiteHeader() {
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const roleHome = auth?.isAuthenticated ? homeForRoles(auth.user?.roles) : null
  const [menuOpen, setMenuOpen] = useState(false)
  const [solid, setSolid] = useState(false)

  // Khi cuộn xuống thì nền thanh đầu trang chuyển từ trong suốt sang mờ đặc
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Phiên cục bộ luôn bị xoá kể cả khi BE lỗi, nên dù kết quả ra sao cũng đưa người dùng về trang đăng nhập
  const handleLogout = async () => {
    try {
      await auth.logout()
    } catch {
      // Bỏ qua: vẫn chuyển về trang đăng nhập
    }
    navigate('/login')
  }

  return (
    <>
    <div className="lv-util">
      <div className="lv-wrap lv-util-bar">
        <span>{TAGLINE}</span>
        <nav aria-label="Liên kết tiện ích">
          {UTILITY_LINKS.map((link) => (
            <a key={link.label} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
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
            <div className="lv-has-mega">
              <a href="/#hero" onClick={() => setMenuOpen(false)}>
                Giải pháp <span aria-hidden="true">▾</span>
              </a>
              <div className="lv-mega" role="group" aria-label="Giải pháp">
                {SOLUTION_LINKS.map((link) => (
                  <a key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>
                    <b>{link.label}</b>
                    <span>{link.text}</span>
                  </a>
                ))}
              </div>
            </div>
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <Link className="lv-logo" to="/" aria-label="DigitalVault, về trang chủ">
          <i aria-hidden="true" />
          DigitalVault
        </Link>

        <div className="lv-acts">
          {auth?.isLoading ? null : auth?.isAuthenticated ? (
            <>
              <span className="lv-user">{auth.user?.fullName}</span>
              {roleHome !== '/' && (
                <Link className="lv-btn lv-gold" to={roleHome}>
                  Trang của tôi
                </Link>
              )}
              <button type="button" className="lv-btn lv-logout" onClick={handleLogout}>
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link className="lv-btn lv-ghost" to="/login">
                Đăng nhập
              </Link>
              <Link className="lv-btn lv-gold" to="/register">
                Tạo két số
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
    </>
  )
}

export default SiteHeader
