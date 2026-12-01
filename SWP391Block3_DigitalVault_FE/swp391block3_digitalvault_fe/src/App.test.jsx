import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

// Cảnh 3D cần WebGL nên thay bằng bản giả trong test
vi.mock('./pages/landing/VaultCanvas', () => ({
  default: () => <div data-testid="vault-canvas" />,
}))

describe('App', () => {
  it('render_RootPath_ShowsLandingPageWithBrandName', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /di sản số của bạn/i })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /legacyvault/i }).length).toBeGreaterThan(0)
  })

  it('render_UnknownPath_ShowsNotFoundMessage', () => {
    render(
      <MemoryRouter initialEntries={['/khong-ton-tai']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText(/không tìm thấy trang/i)).toBeInTheDocument()
  })
})
