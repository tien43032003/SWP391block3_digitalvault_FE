import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import LandingHeader from './LandingHeader'

function renderHeader() {
  return render(
    <MemoryRouter>
      <LandingHeader />
    </MemoryRouter>,
  )
}

describe('LandingHeader', () => {
  it('render_Always_ShowsBrandLinkToTopOfPage', () => {
    renderHeader()

    const logo = screen.getByRole('link', { name: /legacyvault/i })
    expect(logo).toHaveAttribute('href', '#hero')
  })

  it('render_Always_ShowsAnchorNavigationLinks', () => {
    renderHeader()
    const nav = screen.getByRole('navigation', { name: /điều hướng chính/i })

    expect(within(nav).getByRole('link', { name: 'Vai trò' })).toHaveAttribute('href', '#roles')
    expect(within(nav).getByRole('link', { name: 'Quy trình' })).toHaveAttribute('href', '#lifecycle')
    expect(within(nav).getByRole('link', { name: 'Hỏi đáp' })).toHaveAttribute('href', '#faq')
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
})
