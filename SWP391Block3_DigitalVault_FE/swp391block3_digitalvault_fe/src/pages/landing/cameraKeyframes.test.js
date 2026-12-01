import { describe, expect, it } from 'vitest'
import { KEYFRAMES, fitToViewport, sampleCamera } from './cameraKeyframes'

describe('KEYFRAMES', () => {
  it('keyframes_Always_StartAtZeroEndAtOneAndAreSorted', () => {
    expect(KEYFRAMES[0].p).toBe(0)
    expect(KEYFRAMES[KEYFRAMES.length - 1].p).toBe(1)
    for (let i = 1; i < KEYFRAMES.length; i++) {
      expect(KEYFRAMES[i].p).toBeGreaterThan(KEYFRAMES[i - 1].p)
    }
  })
})

describe('sampleCamera', () => {
  it('sampleCamera_ProgressZero_ReturnsFirstKeyframe', () => {
    const first = KEYFRAMES[0]

    expect(sampleCamera(0)).toEqual({
      position: first.position,
      target: first.target,
      doorRotationY: first.doorRotationY,
    })
  })

  it('sampleCamera_ProgressOne_ReturnsLastKeyframe', () => {
    const last = KEYFRAMES[KEYFRAMES.length - 1]

    expect(sampleCamera(1).position).toEqual(last.position)
    expect(sampleCamera(1).doorRotationY).toBe(last.doorRotationY)
  })

  it('sampleCamera_ProgressExactlyOnMiddleKeyframe_ReturnsThatKeyframe', () => {
    const key = KEYFRAMES[1]

    const sample = sampleCamera(key.p)

    sample.position.forEach((v, i) => expect(v).toBeCloseTo(key.position[i]))
    expect(sample.doorRotationY).toBeCloseTo(key.doorRotationY)
  })

  it('sampleCamera_HalfwayBetweenTwoKeyframes_ReturnsTheirAverage', () => {
    const [a, b] = KEYFRAMES
    const mid = (a.p + b.p) / 2

    const sample = sampleCamera(mid)

    sample.position.forEach((v, i) => expect(v).toBeCloseTo((a.position[i] + b.position[i]) / 2))
  })

  it('sampleCamera_ProgressOutOfRange_ClampsToEnds', () => {
    expect(sampleCamera(-2).position).toEqual(KEYFRAMES[0].position)
    expect(sampleCamera(9).position).toEqual(KEYFRAMES[KEYFRAMES.length - 1].position)
  })
})

describe('fitToViewport', () => {
  const sample = { position: [-2, 0.5, 10], target: [-2, 0.5, 0], doorRotationY: 0.3 }

  it('fitToViewport_LandscapeAspect_ReturnsSampleUnchanged', () => {
    expect(fitToViewport(sample, 16 / 9)).toEqual(sample)
  })

  it('fitToViewport_PortraitAspect_CentersHorizontallyAndMovesSceneUp', () => {
    const fitted = fitToViewport(sample, 0.5)

    expect(fitted.position[0]).toBe(0)
    expect(fitted.target[0]).toBe(0)
    expect(fitted.position[1]).toBeLessThan(sample.position[1])
    expect(fitted.target[1]).toBeLessThan(sample.target[1])
  })

  it('fitToViewport_PortraitAspect_PullsCameraBackProportionally', () => {
    const fitted = fitToViewport(sample, 0.5)

    // Hệ số lùi = 1 + (1 / 0.5 - 1) * 0.55 = 1.55
    expect(fitted.position[2]).toBeCloseTo(10 * 1.55)
  })

  it('fitToViewport_AnyAspect_DoesNotChangeDoorRotation', () => {
    expect(fitToViewport(sample, 0.5).doorRotationY).toBe(0.3)
  })
})
