import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Bell } from 'lucide-react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as workspaceApi from '../../api/workspaceApi'
import { AuthContext } from '../../contexts/authContextValue'
import * as keyStore from '../../utils/keyStore'
import { clearActiveKey } from '../../utils/signingKey'
import PortalLayout from './PortalLayout'

vi.mock('../../api/workspaceApi')
vi.mock('../../utils/keyStore')

const groups = [['NHÓM', [['Thông báo', Bell, '/portal/notifications']]]]

function renderPortal(requireSigning) {
  return render(
    <AuthContext.Provider value={{ user: { userId: 7, fullName: 'An', email: 'a@x.vn', roles: ['Owner'] }, logout: vi.fn() }}>
      <MemoryRouter initialEntries={['/portal/notifications']}>
        <Routes>
          <Route path="/portal" element={<PortalLayout role="Owner" label="Chủ" portalName="CỔNG" groups={groups} requireSigning={requireSigning} />}>
            <Route path="notifications" element={<p>Trang con</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('PortalLayout', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    clearActiveKey()
    keyStore.loadKey.mockResolvedValue(null)
    workspaceApi.get.mockResolvedValue('')
  })

  it('render_RequireSigningWithoutKey_BlocksChildPage', async () => {
    renderPortal(true)

    expect(await screen.findByRole('heading', { name: 'Cần ký số để tiếp tục' })).toBeInTheDocument()
    expect(screen.queryByText('Trang con')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Khu vực Chủ' })).toBeInTheDocument()
  })

  it('render_SigningNotRequired_ShowsChildPage', async () => {
    renderPortal(false)

    expect(await screen.findByText('Trang con')).toBeInTheDocument()
  })
})
