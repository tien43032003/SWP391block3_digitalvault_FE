import { describe, expect, it } from 'vitest'
import { activeIndex, captionOpacity, clamp, heroProgress } from './scrollMath'

describe('clamp', () => {
  it('clamp_ValueAboveMax_ReturnsMax', () => {
    expect(clamp(5, 0, 1)).toBe(1)
  })

  it('clamp_ValueBelowMin_ReturnsMin', () => {
    expect(clamp(-3, 0, 1)).toBe(0)
  })

  it('clamp_ValueInsideRange_ReturnsValue', () => {
    expect(clamp(0.4, 0, 1)).toBe(0.4)
  })
})

describe('heroProgress', () => {
  it('heroProgress_TrackTopAtViewportTop_ReturnsZero', () => {
    expect(heroProgress(0, 3000, 800)).toBe(0)
  })

  it('heroProgress_ScrolledHalfOfRange_ReturnsHalf', () => {
    // Khoảng cuộn = 3000 - 800 = 2200, đã cuộn 1100
    expect(heroProgress(-1100, 3000, 800)).toBeCloseTo(0.5)
  })

  it('heroProgress_ScrolledPastEnd_ClampsToOne', () => {
    expect(heroProgress(-5000, 3000, 800)).toBe(1)
  })

  it('heroProgress_TrackBelowViewport_ClampsToZero', () => {
    expect(heroProgress(400, 3000, 800)).toBe(0)
  })

  it('heroProgress_TrackNotTallerThanViewport_ReturnsZeroWithoutNaN', () => {
    expect(heroProgress(-100, 800, 800)).toBe(0)
  })
})

describe('captionOpacity', () => {
  const window = [0.27, 0.46]

  it('captionOpacity_BeforeWindow_ReturnsZero', () => {
    expect(captionOpacity(0.1, window)).toBe(0)
  })

  it('captionOpacity_InsideWindow_ReturnsOne', () => {
    expect(captionOpacity(0.35, window)).toBe(1)
  })

  it('captionOpacity_AfterWindow_ReturnsZero', () => {
    expect(captionOpacity(0.6, window)).toBe(0)
  })

  it('captionOpacity_HalfwayThroughFadeIn_ReturnsHalf', () => {
    expect(captionOpacity(0.27 + 0.02, window)).toBeCloseTo(0.5)
  })

  it('captionOpacity_HalfwayThroughFadeOut_ReturnsHalf', () => {
    expect(captionOpacity(0.46 - 0.02, window)).toBeCloseTo(0.5)
  })

  it('captionOpacity_WindowStartsBeforeZero_IsFullyVisibleAtTop', () => {
    expect(captionOpacity(0, [-0.1, 0.2])).toBe(1)
  })
})

describe('activeIndex', () => {
  it('activeIndex_OneCaptionMostVisible_ReturnsItsIndex', () => {
    expect(activeIndex([0, 0.2, 0.9, 0])).toBe(2)
  })

  it('activeIndex_AllHidden_ReturnsMinusOne', () => {
    expect(activeIndex([0, 0, 0])).toBe(-1)
  })
})
