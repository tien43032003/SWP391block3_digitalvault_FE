import { useContext } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import SigningGate from '../SigningGate'
import { AuthContext } from '../../contexts/authContextValue'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { workspacesForRoles } from '../../utils/roleRoutes'
import '../../pages/auth/auth.css'
import '../../pages/owner/owner.css'
import './workspace.css'

export default function WorkspaceArea({ label, links, requireSigning = false }) {
  const layout = useLayoutContext()
  const auth = useContext(AuthContext)
  const workspaces = workspacesForRoles(auth?.user?.roles)
  return (
    <div className="lv-app">
      <div className="lv-wrap">
        {workspaces.length > 1 && (
          <nav className="lv-actions lv-work-actions lv-work-roles" aria-label="Chuyển khu vực">
            {workspaces.map(([role, to, title]) => (
              <NavLink className="lv-btn lv-ghost" key={role} to={to}>{title}</NavLink>
            ))}
          </nav>
        )}
        <nav className="lv-subnav" aria-label={label}>
          {links.map(([to, title]) => <NavLink key={to} to={to}>{title}</NavLink>)}
        </nav>
        {requireSigning ? <SigningGate><Outlet context={layout} /></SigningGate> : <Outlet context={layout} />}
      </div>
    </div>
  )
}
