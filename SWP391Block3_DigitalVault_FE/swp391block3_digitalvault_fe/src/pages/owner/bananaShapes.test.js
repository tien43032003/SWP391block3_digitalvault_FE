import { describe, expect, it } from 'vitest'
import { bananaShapes } from './bananaShapes'

describe('bananaShapes', () => {
  it.each([[0, 0], [1, 2], [2, 4], [3, 7], [4, 8]])('bananaShapes_Stage%i_Has%iLeaves', (stage, leaves) => {
    expect(bananaShapes(stage, 0).leaves).toHaveLength(leaves)
  })

  it('bananaShapes_Seed_ShowsSeedWithoutTrunk', () => {
    const shapes = bananaShapes(0, 0)

    expect(shapes.seed).toBe(1)
    expect(shapes.trunk).toBeNull()
  })

  it('bananaShapes_FullyGrownAndGreen_HasFruit', () => {
    expect(bananaShapes(4, 0).fruit).toBe(1)
  })

  it('bananaShapes_Wilted_HasNoFruitAndTurnsYellow', () => {
    expect(bananaShapes(4, 1).fruit).toBe(0)
    expect(bananaShapes(4, 1).colors.leafTop).not.toBe(bananaShapes(4, 0).colors.leafTop)
  })

  it('bananaShapes_Dead_LeansOver', () => {
    expect(bananaShapes(3, 0).lean).toBe(0)
    expect(bananaShapes(3, 2).lean).toBeGreaterThan(0)
  })
})
