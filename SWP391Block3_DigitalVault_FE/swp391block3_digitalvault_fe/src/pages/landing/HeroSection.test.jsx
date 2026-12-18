import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HeroSection from './HeroSection'

function renderHero(props = {}) {
  return render(
    <MemoryRouter>
      <HeroSection motionOff={false} {...props} />
    </MemoryRouter>,
  )
}

describe('HeroSection', () => {
  it('render_Always_ShowsMainHeadingAsLevelOne', () => {
    renderHero()

    expect(screen.getByRole('heading', { level: 1, name: /lưu giữ hôm nay/i })).toBeInTheDocument()
  })

  it('render_Always_ShowsCallToActionLinks', () => {
    renderHero()

    expect(screen.getByRole('link', { name: 'Tạo két số miễn phí' })).toHaveAttribute('href', '/register')
    expect(screen.getByRole('link', { name: 'Xem quy trình' })).toHaveAttribute('href', '#lifecycle')
  })

  it('render_Always_ShowsFourHandoverStepsInOrderInsideDossierCard', () => {
    renderHero()

    const steps = screen.getAllByRole('listitem')
    expect(steps.map((step) => within(step).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'Chủ sở hữu lập di nguyện',
      'Người thực thi gửi hồ sơ',
      'Người xác minh thẩm định',
      'Mở quyền cho người thừa kế',
    ])
  })

  it('render_Always_ShowsStatusOfEachStep', () => {
    renderHero()

    const statuses = screen.getAllByRole('listitem').map((step) => within(step).getByTestId('step-status').textContent)
    expect(statuses).toEqual(['Hoàn tất', 'Hoàn tất', 'Đang xử lý', 'Chờ'])
  })

  it('render_Always_LabelsDossierAsIllustration', () => {
    renderHero()

    expect(screen.getByText('Minh hoạ')).toBeInTheDocument()
  })

  it('render_Always_HasLabelledRegionWithHeroAnchor', () => {
    const { container } = renderHero()

    expect(screen.getByRole('region', { name: /giới thiệu digitalvault/i })).toBe(container.querySelector('#hero'))
  })

  it('render_Always_DoesNotUseWebGlCanvas', () => {
    const { container } = renderHero()

    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })
})
