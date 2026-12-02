import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import GoogleButton from './GoogleButton'

describe('GoogleButton', () => {
  it('render_Default_ShowsContinueWithGoogleLinkToBackendStart', () => {
    render(<GoogleButton />)

    const link = screen.getByRole('link', { name: 'Tiếp tục với Google' })
    // Là liên kết thường (điều hướng cả trang), không phải Link của router vì BE sẽ chuyển sang Google
    expect(link).toHaveAttribute('href', `/api/auth/google/start?origin=${encodeURIComponent(window.location.origin)}`)
  })

  it('render_WithLabel_UsesGivenLabel', () => {
    render(<GoogleButton label="Đăng ký với Google" />)

    expect(screen.getByRole('link', { name: 'Đăng ký với Google' })).toBeInTheDocument()
  })

  it('render_Always_HidesDecorativeLogoFromScreenReaders', () => {
    const { container } = render(<GoogleButton />)

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
