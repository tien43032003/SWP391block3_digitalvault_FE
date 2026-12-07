import { NavLink, Outlet } from 'react-router-dom'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import './owner.css'

// Khung khu vực Chủ sở hữu: thanh điều hướng con ở trên rồi tới trang con.
// Header, footer và <main> do PublicLayout cấp; context của layout được chuyển tiếp xuống trang con
function OwnerArea() {
  const layoutContext = useLayoutContext()

  return (
    <div className="lv-app">
      <div className="lv-wrap">
        <nav className="lv-subnav" aria-label="Khu vực Chủ sở hữu">
          <NavLink to="/owner/vaults">Két số</NavLink>
          <NavLink to="/owner/assets">Tài sản</NavLink>
          <NavLink to="/owner/beneficiaries">Người thụ hưởng</NavLink>
        </nav>
        <Outlet context={layoutContext} />
      </div>
    </div>
  )
}

export default OwnerArea
