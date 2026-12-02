import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HeroSection from './HeroSection'

// Cảnh 3D cần WebGL nên thay bằng bản giả trong test
vi.mock('./VaultCanvas', () => ({
  default: (props) => <div data-testid="vault-canvas" data-motion-off={String(props.motionOff)} />,
}))

function renderHero(props = {}) {
  return render(
    <MemoryRouter>
      <HeroSection motionOff={false} {...props} />
    </MemoryRouter>,
  )
}

// Giả lập đã cuộn tới tiến độ p của khối hero
function scrollHeroTo(p) {
  const track = screen.getByRole('region', { name: /giới thiệu legacyvault/i })
  const viewport = 800
  const height = 3680
  Object.defineProperty(window, 'innerHeight', { value: viewport, configurable: true })
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ top: -p * (height - viewport), height })
  fireEvent.scroll(window)
}

const opacityOf = (headingName) =>
  screen.getByRole('heading', { name: headingName }).closest('.lv-cap').style.opacity

describe('HeroSection', () => {
  it('render_Always_ShowsMainHeadingAsLevelOne', () => {
    renderHero()

    expect(screen.getByRole('heading', { level: 1, name: /di sản số của bạn/i })).toBeInTheDocument()
  })

  it('render_Always_ShowsCallToActionLinks', () => {
    renderHero()

    expect(screen.getByRole('link', { name: 'Tạo két số miễn phí' })).toHaveAttribute('href', '/register')
    expect(screen.getByRole('link', { name: 'Xem vai trò' })).toHaveAttribute('href', '#roles')
  })

  it('render_Always_ShowsThreeChapterHeadings', () => {
    renderHero()

    expect(screen.getByRole('heading', { name: 'Lưu trữ' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Xác minh' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bàn giao' })).toBeInTheDocument()
  })

  it('render_AtTopOfPage_OnlyIntroCaptionIsVisible', () => {
    renderHero()

    expect(opacityOf(/di sản số của bạn/i)).toBe('1')
    expect(opacityOf('Lưu trữ')).toBe('0')
  })

  it('scroll_IntoFirstChapter_ShowsStorageCaptionAndHidesIntro', () => {
    renderHero()

    scrollHeroTo(0.37)

    expect(opacityOf('Lưu trữ')).toBe('1')
    expect(opacityOf(/di sản số của bạn/i)).toBe('0')
  })

  it('scroll_IntoLastChapter_ShowsHandoverCaption', () => {
    renderHero()

    scrollHeroTo(0.9)

    expect(opacityOf('Bàn giao')).toBe('1')
    expect(opacityOf('Xác minh')).toBe('0')
  })

  it('scroll_IntoSecondChapter_MarksMatchingRailTickActive', () => {
    const { container } = renderHero()

    scrollHeroTo(0.6)

    const ticks = [...container.querySelectorAll('.lv-rail i')]
    expect(ticks).toHaveLength(4)
    expect(ticks.map((tick) => tick.classList.contains('lv-on'))).toEqual([false, false, true, false])
  })

  it('render_Always_RendersVaultCanvasAndPassesMotionPreference', async () => {
    renderHero({ motionOff: true })

    const canvas = await screen.findByTestId('vault-canvas')

    expect(canvas).toHaveAttribute('data-motion-off', 'true')
  })

  it('scroll_AfterRefDetachedBeforeCleanup_DoesNotThrow', () => {
    // React gỡ ref trước khi chạy cleanup của effect; giả lập bằng cách không cho gỡ listener
    const removeSpy = vi.spyOn(window, 'removeEventListener').mockImplementation(() => {})
    const { unmount } = renderHero()
    unmount()

    expect(() => fireEvent.scroll(window)).not.toThrow()

    removeSpy.mockRestore()
  })
})
