import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SiteFooter from './SiteFooter'

const baseProps = { motionOff: false, highContrast: false, onToggleMotion: () => {}, onToggleContrast: () => {} }

const renderFooter = (props = {}) =>
  render(
    <MemoryRouter>
      <SiteFooter {...baseProps} {...props} />
    </MemoryRouter>,
  )

describe('SiteFooter', () => {
  it('render_Always_ShowsBrandColumnsAndDisclaimer', () => {
    renderFooter()
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('link', { name: /digitalvault/i })).toHaveAttribute('href', '/')
    expect(within(footer).getByRole('heading', { name: 'Sản phẩm' })).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Hỗ trợ' })).toBeInTheDocument()
    expect(within(footer).getByText(/không thay thế luật sư hay di chúc hợp lệ/i)).toBeInTheDocument()
  })

  it('render_Always_ProductLinksPointToLandingAnchors', () => {
    renderFooter()
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('link', { name: 'Vai trò' })).toHaveAttribute('href', '/#roles')
    expect(within(footer).getByRole('link', { name: 'Câu hỏi thường gặp' })).toHaveAttribute('href', '/#faq')
  })

  it('render_Always_AccountLinksPointToAppRoutes', () => {
    renderFooter()
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login')
    expect(within(footer).getByRole('link', { name: 'Đăng ký' })).toHaveAttribute('href', '/register')
  })

  it('render_SwitchesReflectCurrentPreferences', () => {
    renderFooter({ motionOff: true, highContrast: false })

    expect(screen.getByRole('switch', { name: 'Giảm chuyển động' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'Tăng tương phản' })).toHaveAttribute('aria-checked', 'false')
  })

  it('switch_Click_CallsMatchingHandler', async () => {
    const onToggleMotion = vi.fn()
    const onToggleContrast = vi.fn()
    renderFooter({ onToggleMotion, onToggleContrast })

    await userEvent.click(screen.getByRole('switch', { name: 'Giảm chuyển động' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Tăng tương phản' }))

    expect(onToggleMotion).toHaveBeenCalledTimes(1)
    expect(onToggleContrast).toHaveBeenCalledTimes(1)
  })

  it('render_Always_ShowsCallToActionRowAboveColumns', () => {
    renderFooter()
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('heading', { name: /sẵn sàng lưu giữ/i })).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'Tạo két số' })).toHaveAttribute('href', '/register')
    expect(within(footer).getByRole('link', { name: 'Xem quy trình' })).toHaveAttribute('href', '/#lifecycle')
  })

  it('render_Always_ShowsRolesColumnWithThreeRoles', () => {
    renderFooter()
    const footer = screen.getByRole('contentinfo')

    expect(within(footer).getByRole('heading', { name: 'Vai trò' })).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'Người xác minh' })).toHaveAttribute('href', '/#roles')
  })
})
