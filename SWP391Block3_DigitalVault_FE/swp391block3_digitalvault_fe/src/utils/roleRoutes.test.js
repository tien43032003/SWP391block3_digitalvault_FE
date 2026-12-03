import { describe, expect, it } from 'vitest'
import { homeForRoles, safeRedirectPath } from './roleRoutes'

describe('homeForRoles', () => {
  it('homeForRoles_Owner_ReturnsOwnerVaults', () => {
    expect(homeForRoles(['Owner'])).toBe('/owner/vaults')
  })

  it('homeForRoles_Executor_ReturnsExecutorHandovers', () => {
    expect(homeForRoles(['Executor'])).toBe('/executor/handovers')
  })

  it('homeForRoles_LegalVerifier_ReturnsVerifierHandovers', () => {
    expect(homeForRoles(['LegalVerifier'])).toBe('/verifier/handovers')
  })

  it('homeForRoles_Beneficiary_ReturnsBeneficiaryHandovers', () => {
    expect(homeForRoles(['Beneficiary'])).toBe('/beneficiary/handovers')
  })

  it('homeForRoles_Admin_ReturnsAdminUsers', () => {
    expect(homeForRoles(['Admin'])).toBe('/admin/users')
  })

  it('homeForRoles_SeveralRoles_UsesFixedPriorityOrder', () => {
    // Admin > LegalVerifier > Owner > Executor > Beneficiary
    expect(homeForRoles(['Owner', 'Admin'])).toBe('/admin/users')
    expect(homeForRoles(['Owner', 'LegalVerifier'])).toBe('/verifier/handovers')
    expect(homeForRoles(['Beneficiary', 'Owner'])).toBe('/owner/vaults')
    expect(homeForRoles(['Beneficiary', 'Executor'])).toBe('/executor/handovers')
  })

  it('homeForRoles_OldVerifierName_IsNoLongerARole', () => {
    // BE đổi tên vai trò thành LegalVerifier; tên cũ không còn ý nghĩa
    expect(homeForRoles(['Verifier'])).toBe('/')
  })

  it('homeForRoles_UnknownRole_FallsBackToRoot', () => {
    expect(homeForRoles(['User'])).toBe('/')
  })

  it('homeForRoles_EmptyOrMissing_FallsBackToRoot', () => {
    expect(homeForRoles([])).toBe('/')
    expect(homeForRoles(undefined)).toBe('/')
  })
})

describe('safeRedirectPath', () => {
  it('safeRedirectPath_InternalPath_ReturnsIt', () => {
    expect(safeRedirectPath('/executor/handovers')).toBe('/executor/handovers')
  })

  it('safeRedirectPath_Missing_ReturnsNull', () => {
    expect(safeRedirectPath(undefined)).toBeNull()
    expect(safeRedirectPath('')).toBeNull()
  })

  it('safeRedirectPath_ExternalOrProtocolRelativeUrl_ReturnsNull', () => {
    expect(safeRedirectPath('https://evil.example')).toBeNull()
    expect(safeRedirectPath('//evil.example')).toBeNull()
  })

  it('safeRedirectPath_LoginPages_ReturnsNullToAvoidLoops', () => {
    expect(safeRedirectPath('/login')).toBeNull()
    expect(safeRedirectPath('/login/2fa')).toBeNull()
  })
})
