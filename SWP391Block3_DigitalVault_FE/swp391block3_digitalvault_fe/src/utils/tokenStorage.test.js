import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from './tokenStorage'

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('getAccessToken_NoTokenSaved_ReturnsNull', () => {
    expect(getAccessToken()).toBeNull()
  })

  it('setAccessToken_ValidToken_CanBeReadBack', () => {
    setAccessToken('abc.def.ghi')

    expect(getAccessToken()).toBe('abc.def.ghi')
  })

  it('clearTokens_TokenSaved_RemovesToken', () => {
    setAccessToken('abc.def.ghi')

    clearTokens()

    expect(getAccessToken()).toBeNull()
  })

  it('getRefreshToken_NoTokenSaved_ReturnsNull', () => {
    expect(getRefreshToken()).toBeNull()
  })

  it('setRefreshToken_ValidToken_CanBeReadBack', () => {
    setRefreshToken('refresh-123')

    expect(getRefreshToken()).toBe('refresh-123')
  })

  it('clearTokens_BothTokensSaved_RemovesBoth', () => {
    setAccessToken('access-1')
    setRefreshToken('refresh-1')

    clearTokens()

    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })
})
