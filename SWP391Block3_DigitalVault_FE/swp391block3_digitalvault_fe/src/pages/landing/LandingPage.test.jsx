import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PublicLayout from '../../components/layout/PublicLayout'
import LandingPage from './LandingPage'

vi.mock('./VaultCanvas', () => ({
  default: () => <div data-testid="vault-canvas" />,
}))

// Trang chủ luôn được dựng bên trong PublicLayout nên test cũng dựng như vậy
function renderPage() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('LandingPage', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.motion
  })

  it('render_Always_HasHeaderMainAndFooterLandmarks', () => {
    renderPage()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_Always_HasExactlyOneLevelOneHeading', () => {
    renderPage()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('render_Always_ShowsAllMainSections', () => {
    const { container } = renderPage()

    ;['hero', 'roles', 'lifecycle', 'audit', 'faq'].forEach((id) => {
      expect(container.querySelector(`#${id}`)).toBeInTheDocument()
    })
  })

  it('render_Always_UsesNewBrandNameNotOldOne', () => {
    renderPage()

    expect(screen.getAllByText(/legacyvault/i).length).toBeGreaterThan(0)
    expect(screen.queryByText(/digital vault/i)).not.toBeInTheDocument()
  })

  it('motionSwitch_Click_TurnsMotionOffOnTheDocument', async () => {
    renderPage()
    expect(document.documentElement.dataset.motion).toBe('on')

    await userEvent.click(screen.getByRole('switch', { name: 'Giảm chuyển động' }))

    expect(document.documentElement.dataset.motion).toBe('off')
    expect(screen.getByRole('switch', { name: 'Giảm chuyển động' })).toHaveAttribute('aria-checked', 'true')
  })
})
