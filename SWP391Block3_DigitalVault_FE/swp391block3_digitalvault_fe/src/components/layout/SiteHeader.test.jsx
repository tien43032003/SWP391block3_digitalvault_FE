import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SiteHeader from './SiteHeader'

function renderHeader() {
  return render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  )
}

describe('SiteHeader', () => {
  it('render_Always_ShowsBrandLinkToHomePage', () => {
    renderHeader()

    expect(screen.getByRole('link', { name: /digitalvault/i })).toHaveAttribute('href', '/')
  })

  it('render_Always_ShowsNavigationLinksPointingToLandingAnchors', () => {
    renderHeader()
    const nav = screen.getByRole('navigation', { name: /điều hướng chính/i })

    // Dùng đường dẫn tuyệt đối để menu hoạt động cả khi đang ở trang khác (đăng nhập, đăng ký...)
    expect(within(nav).getByRole('link', { name: 'Vai trò' })).toHaveAttribute('href', '/#roles')
    expect(within(nav).getByRole('link', { name: 'Quy trình' })).toHaveAttribute('href', '/#lifecycle')
    expect(within(nav).getByRole('link', { name: 'Hỏi đáp' })).toHaveAttribute('href', '/#faq')
  })

  it('render_Always_ShowsLoginAndRegisterLinks', () => {
    renderHeader()
    const header = screen.getByRole('banner')

    expect(within(header).getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login')
    expect(within(header).getByRole('link', { name: 'Tạo két số' })).toHaveAttribute('href', '/register')
  })

  it('menuButton_Click_TogglesExpandedState', async () => {
    renderHeader()
    const button = screen.getByRole('button', { name: /menu/i })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('navLink_ClickWhileMenuOpen_ClosesMenu', async () => {
    renderHeader()
    const button = screen.getByRole('button', { name: /menu/i })
    await userEvent.click(button)

    await userEvent.click(screen.getByRole('link', { name: 'Hỏi đáp' }))

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('scroll_PastThreshold_AddsSolidBackgroundClass', () => {
    renderHeader()
    const header = screen.getByRole('banner')
    expect(header).not.toHaveClass('lv-solid')

    window.scrollY = 120
    fireEvent.scroll(window)

    expect(header).toHaveClass('lv-solid')
    window.scrollY = 0
  })

  it('render_Always_ShowsUtilityBarWithTaglineAndSupportLinks', () => {
    renderHeader()

    expect(screen.getByText(/lưu trữ và bàn giao tài sản số/i)).toBeInTheDocument()
    const util = screen.getByRole('navigation', { name: /liên kết tiện ích/i })
    expect(within(util).getByRole('link', { name: 'Hỗ trợ' })).toHaveAttribute('href', '/#faq')
    expect(within(util).getByRole('link', { name: 'Bảo mật' })).toHaveAttribute('href', '/#audit')
  })

  it('render_Always_ShowsSolutionsMenuWithFourEntries', () => {
    renderHeader()
    const nav = screen.getByRole('navigation', { name: /điều hướng chính/i })
    const mega = within(nav).getByRole('group', { name: 'Giải pháp' })

    expect(within(mega).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/#hero',
      '/#roles',
      '/#lifecycle',
      '/#audit',
    ])
    expect(within(mega).getByRole('link', { name: /nhật ký hoạt động/i })).toBeInTheDocument()
  })

  it('render_Always_SolutionsTriggerLinksToHero', () => {
    renderHeader()
    const nav = screen.getByRole('navigation', { name: /điều hướng chính/i })

    expect(within(nav).getByRole('link', { name: /^giải pháp/i })).toHaveAttribute('href', '/#hero')
  })
})
