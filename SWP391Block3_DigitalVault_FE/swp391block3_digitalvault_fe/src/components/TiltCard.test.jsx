import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import TiltCard from './TiltCard'

function mockRect(element) {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 100 })
}

describe('TiltCard', () => {
  it('render_Always_ShowsChildren', () => {
    render(<TiltCard>Nội dung thẻ</TiltCard>)

    expect(screen.getByText('Nội dung thẻ')).toBeInTheDocument()
  })

  it('mouseMove_OverCard_TiltsTowardPointer', () => {
    render(<TiltCard data-testid="the">Nội dung</TiltCard>)
    const card = screen.getByTestId('the')
    mockRect(card)

    fireEvent.mouseMove(card, { clientX: 200, clientY: 50 })

    expect(card.style.transform).toMatch(/rotateY\(\d/)
  })

  it('mouseLeave_AfterTilt_ResetsTransform', () => {
    render(<TiltCard data-testid="the">Nội dung</TiltCard>)
    const card = screen.getByTestId('the')
    mockRect(card)
    fireEvent.mouseMove(card, { clientX: 200, clientY: 50 })

    fireEvent.mouseLeave(card)

    expect(card.style.transform).toBe('')
  })

  it('mouseMove_MotionOff_DoesNotTilt', () => {
    render(
      <TiltCard motionOff data-testid="the">
        Nội dung
      </TiltCard>,
    )
    const card = screen.getByTestId('the')
    mockRect(card)

    fireEvent.mouseMove(card, { clientX: 200, clientY: 50 })

    expect(card.style.transform).toBe('')
  })

  it('render_ClassNameAndTag_AreApplied', () => {
    render(
      <TiltCard as="section" className="mau" data-testid="the">
        Nội dung
      </TiltCard>,
    )

    const card = screen.getByTestId('the')
    expect(card.tagName).toBe('SECTION')
    expect(card).toHaveClass('mau')
  })
})
