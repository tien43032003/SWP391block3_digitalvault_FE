import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import OwnerArea from './OwnerArea'

function Child() {
  const { motionOff } = useLayoutContext()
  return <p>Nội dung con motion-off:{String(motionOff)}</p>
}

function renderArea(path = '/owner/vaults') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        {/* Giả lập PublicLayout cấp outlet context */}
        <Route element={<Outlet context={{ motionOff: true }} />}>
          <Route element={<OwnerArea />}>
            <Route path="/owner/vaults" element={<Child />} />
            <Route path="/owner/khac" element={<p>Trang khác</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('OwnerArea', () => {
  it('render_Always_ShowsOwnerNavigationWithVaultsLink', () => {
    renderArea()

    const nav = screen.getByRole('navigation', { name: /khu vực chủ sở hữu/i })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Két số' })).toHaveAttribute('href', '/owner/vaults')
  })

  it('render_Always_ShowsAssetsLinkToAssetsPage', () => {
    renderArea()

    expect(screen.getByRole('link', { name: 'Tài sản' })).toHaveAttribute('href', '/owner/assets')
  })

  it('render_Always_ShowsBeneficiariesLink', () => {
    renderArea()

    expect(screen.getByRole('link', { name: 'Người thụ hưởng' })).toHaveAttribute('href', '/owner/beneficiaries')
  })

  it('render_Always_ListsUpcomingFeaturesAsNotClickable', () => {
    renderArea()

    for (const name of ['Giấy tờ', 'Người thực thi', 'Bàn giao', 'Xác nhận còn sống', 'Gói dịch vụ', 'Tài khoản']) {
      expect(screen.getByText(name)).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: new RegExp(name) })).not.toBeInTheDocument()
    }
    expect(screen.getAllByText('Sắp có')).toHaveLength(6)
  })

  it('render_OnVaultsPage_MarksVaultsLinkAsCurrent', () => {
    renderArea('/owner/vaults')

    expect(screen.getByRole('link', { name: 'Két số' })).toHaveAttribute('aria-current', 'page')
  })

  it('render_OnAnotherPage_DoesNotMarkVaultsLinkAsCurrent', () => {
    renderArea('/owner/khac')

    expect(screen.getByRole('link', { name: 'Két số' })).not.toHaveAttribute('aria-current')
  })

  it('render_Always_ShowsChildRouteAndForwardsLayoutContext', () => {
    renderArea()

    expect(screen.getByText('Nội dung con motion-off:true')).toBeInTheDocument()
  })
})
