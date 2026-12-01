import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import Reveal from './Reveal'

// Giả lập IntersectionObserver để chủ động kích hoạt "đã vào khung nhìn"
function stubObserver() {
  const instances = []
  class FakeObserver {
    constructor(callback) {
      this.callback = callback
      this.observe = vi.fn()
      this.unobserve = vi.fn()
      this.disconnect = vi.fn()
      instances.push(this)
    }
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  return instances
}

describe('Reveal', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('render_NoIntersectionObserverSupport_ShowsContentImmediately', () => {
    render(<Reveal>Nội dung</Reveal>)

    expect(screen.getByText('Nội dung')).toHaveClass('lv-reveal', 'lv-in')
  })

  it('render_ObserverAvailable_HidesUntilIntersecting', () => {
    stubObserver()

    render(<Reveal>Nội dung</Reveal>)

    expect(screen.getByText('Nội dung')).toHaveClass('lv-reveal')
    expect(screen.getByText('Nội dung')).not.toHaveClass('lv-in')
  })

  it('render_ElementEntersViewport_AddsInClassAndStopsObserving', () => {
    const instances = stubObserver()
    render(<Reveal>Nội dung</Reveal>)
    const element = screen.getByText('Nội dung')

    act(() => instances[0].callback([{ isIntersecting: true, target: element }]))

    expect(element).toHaveClass('lv-in')
    expect(instances[0].unobserve).toHaveBeenCalledWith(element)
  })

  it('render_MotionOff_ShowsContentImmediatelyEvenWithObserver', () => {
    stubObserver()

    render(<Reveal motionOff>Nội dung</Reveal>)

    expect(screen.getByText('Nội dung')).toHaveClass('lv-in')
  })

  it('render_CustomTagAndClass_UsesThem', () => {
    render(
      <Reveal as="section" className="mau" data-testid="khoi">
        Nội dung
      </Reveal>,
    )

    const element = screen.getByTestId('khoi')
    expect(element.tagName).toBe('SECTION')
    expect(element).toHaveClass('mau', 'lv-reveal')
  })
})
