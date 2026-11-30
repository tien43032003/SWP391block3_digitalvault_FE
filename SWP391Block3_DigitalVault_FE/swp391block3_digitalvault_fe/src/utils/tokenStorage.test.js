import { beforeEach, describe, expect, it } from 'vitest'
import { clearTokens, getAccessToken, setAccessToken } from './tokenStorage'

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
})
