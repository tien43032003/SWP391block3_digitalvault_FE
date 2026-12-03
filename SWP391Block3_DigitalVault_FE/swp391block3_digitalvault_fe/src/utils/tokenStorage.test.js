import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  purgeLegacyTokens,
  setAccessToken,
  setRefreshToken,
} from './tokenStorage'

describe('tokenStorage', () => {
  beforeEach(() => {
    sessionStorage.clear()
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

  // Token chỉ sống trong tab: đóng tab là mất phiên, nên phải nằm ở sessionStorage chứ không phải localStorage
  it('setTokens_AnyToken_AreKeptInSessionStorageOnly', () => {
    setAccessToken('access-1')
    setRefreshToken('refresh-1')

    expect(sessionStorage.getItem('dv_access_token')).toBe('access-1')
    expect(sessionStorage.getItem('dv_refresh_token')).toBe('refresh-1')
    expect(localStorage.getItem('dv_access_token')).toBeNull()
    expect(localStorage.getItem('dv_refresh_token')).toBeNull()
  })

  it('getTokens_OnlyLegacyLocalStorageTokensPresent_ReturnsNull', () => {
    // Token của phiên đăng nhập kiểu cũ không được dùng lại: người dùng phải đăng nhập mới
    localStorage.setItem('dv_access_token', 'old-access')
    localStorage.setItem('dv_refresh_token', 'old-refresh')

    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('clearTokens_LegacyTokensStillInLocalStorage_RemovesThemToo', () => {
    localStorage.setItem('dv_access_token', 'old-access')
    localStorage.setItem('dv_refresh_token', 'old-refresh')

    clearTokens()

    expect(localStorage.getItem('dv_access_token')).toBeNull()
    expect(localStorage.getItem('dv_refresh_token')).toBeNull()
  })

  it('purgeLegacyTokens_Called_RemovesOnlyTheOldTokensAndKeepsOtherSettings', () => {
    localStorage.setItem('dv_access_token', 'old-access')
    localStorage.setItem('dv_refresh_token', 'old-refresh')
    localStorage.setItem('lv-motion-off', '1')
    setAccessToken('current-access')

    purgeLegacyTokens()

    expect(localStorage.getItem('dv_access_token')).toBeNull()
    expect(localStorage.getItem('dv_refresh_token')).toBeNull()
    expect(localStorage.getItem('lv-motion-off')).toBe('1')
    expect(getAccessToken()).toBe('current-access')
  })
})
