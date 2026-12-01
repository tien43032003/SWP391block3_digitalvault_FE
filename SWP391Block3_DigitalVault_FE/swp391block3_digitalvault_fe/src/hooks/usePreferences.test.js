import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { usePreferences } from './usePreferences'

// jsdom không có matchMedia nên giả lập: reduce = true nghĩa là hệ điều hành bật "giảm chuyển động"
function stubMatchMedia(reduce) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce })
}

describe('usePreferences', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.motion
    delete document.documentElement.dataset.contrast
    stubMatchMedia(false)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('init_SystemDoesNotPreferReducedMotion_MotionIsOn', () => {
    const { result } = renderHook(() => usePreferences())

    expect(result.current.motionOff).toBe(false)
    expect(document.documentElement.dataset.motion).toBe('on')
  })

  it('init_SystemPrefersReducedMotion_MotionIsOff', () => {
    stubMatchMedia(true)

    const { result } = renderHook(() => usePreferences())

    expect(result.current.motionOff).toBe(true)
    expect(document.documentElement.dataset.motion).toBe('off')
  })

  it('init_SavedChoiceIsMotionOff_MotionIsOff', () => {
    localStorage.setItem('lv-motion-off', '1')

    const { result } = renderHook(() => usePreferences())

    expect(result.current.motionOff).toBe(true)
  })

  it('toggleMotion_FromOn_TurnsOffAndPersists', () => {
    const { result } = renderHook(() => usePreferences())

    act(() => result.current.toggleMotion())

    expect(result.current.motionOff).toBe(true)
    expect(document.documentElement.dataset.motion).toBe('off')
    expect(localStorage.getItem('lv-motion-off')).toBe('1')
  })

  it('toggleMotion_CalledTwice_ReturnsToOn', () => {
    const { result } = renderHook(() => usePreferences())

    act(() => result.current.toggleMotion())
    act(() => result.current.toggleMotion())

    expect(result.current.motionOff).toBe(false)
    expect(localStorage.getItem('lv-motion-off')).toBe('0')
  })

  it('toggleContrast_FromNormal_TurnsHighAndPersists', () => {
    const { result } = renderHook(() => usePreferences())

    expect(result.current.highContrast).toBe(false)
    act(() => result.current.toggleContrast())

    expect(result.current.highContrast).toBe(true)
    expect(document.documentElement.dataset.contrast).toBe('high')
    expect(localStorage.getItem('lv-contrast-high')).toBe('1')
  })

  it('init_LocalStorageThrows_FallsBackToDefaultsWithoutCrashing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    const { result } = renderHook(() => usePreferences())
    act(() => result.current.toggleMotion())

    expect(result.current.motionOff).toBe(true)
  })

  it('init_MatchMediaMissing_DefaultsToMotionOn', () => {
    delete window.matchMedia

    const { result } = renderHook(() => usePreferences())

    expect(result.current.motionOff).toBe(false)
  })
})
