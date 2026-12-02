import { describe, expect, it } from 'vitest'
import { tiltFromPointer, tiltTransform } from './tilt'

const rect = { left: 100, top: 50, width: 200, height: 100 }

describe('tiltFromPointer', () => {
  it('tiltFromPointer_PointerAtCenter_ReturnsNoTilt', () => {
    expect(tiltFromPointer(rect, 200, 100, 6)).toEqual({ rotateX: 0, rotateY: 0 })
  })

  it('tiltFromPointer_PointerAtRightEdge_TiltsRightByMax', () => {
    expect(tiltFromPointer(rect, 300, 100, 6).rotateY).toBeCloseTo(6)
  })

  it('tiltFromPointer_PointerAtLeftEdge_TiltsLeftByMax', () => {
    expect(tiltFromPointer(rect, 100, 100, 6).rotateY).toBeCloseTo(-6)
  })

  it('tiltFromPointer_PointerAtTopEdge_TiltsTowardViewerByMax', () => {
    expect(tiltFromPointer(rect, 200, 50, 6).rotateX).toBeCloseTo(6)
  })

  it('tiltFromPointer_PointerOutsideElement_ClampsToMax', () => {
    const tilt = tiltFromPointer(rect, 900, -500, 6)

    expect(tilt.rotateY).toBe(6)
    expect(tilt.rotateX).toBe(6)
  })

  it('tiltFromPointer_ZeroSizedElement_ReturnsNoTiltWithoutNaN', () => {
    expect(tiltFromPointer({ left: 0, top: 0, width: 0, height: 0 }, 10, 10, 6)).toEqual({ rotateX: 0, rotateY: 0 })
  })
})

describe('tiltTransform', () => {
  it('tiltTransform_Angles_BuildsPerspectiveTransform', () => {
    expect(tiltTransform({ rotateX: 2, rotateY: -3 })).toBe('perspective(1100px) rotateX(2deg) rotateY(-3deg)')
  })
})
