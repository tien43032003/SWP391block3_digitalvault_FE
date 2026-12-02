import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { usePreferences } from '../../hooks/usePreferences'
import SiteFooter from './SiteFooter'
import SiteHeader from './SiteHeader'
import '../../pages/landing/landing.css'

// Khung chung cho các trang công khai: header, nội dung trang, footer.
// Tuỳ chọn trợ năng giữ ở đây một chỗ và chuyển xuống trang qua Outlet context
function PublicLayout() {
  const { motionOff, highContrast, toggleMotion, toggleContrast } = usePreferences()
  const { hash } = useLocation()

  // Mở thẳng /#faq từ trang khác: trình duyệt xử lý neo trước khi React dựng xong nên phải tự cuộn tới mục
  useEffect(() => {
    if (!hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [hash])

  return (
    <div className="lv-page">
      <a className="lv-skip" href="#main">
        Bỏ qua điều hướng
      </a>
      <SiteHeader />
      <main id="main">
        <Outlet context={{ motionOff }} />
      </main>
      <SiteFooter
        motionOff={motionOff}
        highContrast={highContrast}
        onToggleMotion={toggleMotion}
        onToggleContrast={toggleContrast}
      />
    </div>
  )
}

export default PublicLayout
