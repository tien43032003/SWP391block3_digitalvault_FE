import { NavLink, Outlet } from 'react-router-dom'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import './owner.css'

// Chức năng nằm trong kế hoạch nhưng chưa làm: hiện mờ để thấy đủ flow
const UPCOMING = ['Giấy tờ', 'Người thực thi', 'Bàn giao', 'Xác nhận còn sống', 'Gói dịch vụ', 'Tài khoản']

// Khung khu vực Chủ sở hữu: menu chức năng bên trái, trang con bên phải.
// Header, footer và <main> do PublicLayout cấp; context của layout được chuyển tiếp xuống trang con
function OwnerArea() {
  const layoutContext = useLayoutContext()

  return (
    <div className="lv-app">
      <div className="lv-wrap lv-shell">
        <nav className="lv-subnav" aria-label="Khu vực Chủ sở hữu">
          <NavLink to="/owner/vaults">Két số</NavLink>
          <NavLink to="/owner/assets">Tài sản</NavLink>
          <NavLink to="/owner/beneficiaries">Người thụ hưởng</NavLink>
          {UPCOMING.map((name) => (
            <span key={name} className="lv-soon">
              {name} <small>Sắp có</small>
            </span>
          ))}
        </nav>
        <div className="lv-content">
          <Outlet context={layoutContext} />
        </div>
      </div>
    </div>
  )
}

export default OwnerArea
