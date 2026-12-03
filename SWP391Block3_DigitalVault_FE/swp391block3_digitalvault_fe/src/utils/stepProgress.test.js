import { describe, expect, it } from 'vitest'
import { activeStepIndex } from './stepProgress'

describe('activeStepIndex', () => {
  it('activeStepIndex_AllStepsBelowMiddle_ReturnsFirst', () => {
    expect(activeStepIndex([500, 900, 1300], 800)).toBe(0)
  })

  it('activeStepIndex_SecondStepPassedMiddle_ReturnsSecond', () => {
    expect(activeStepIndex([-200, 300, 700], 800)).toBe(1)
  })

  it('activeStepIndex_AllStepsPassedMiddle_ReturnsLast', () => {
    expect(activeStepIndex([-900, -500, -100], 800)).toBe(2)
  })

  it('activeStepIndex_EmptyList_ReturnsZero', () => {
    expect(activeStepIndex([], 800)).toBe(0)
  })
})
