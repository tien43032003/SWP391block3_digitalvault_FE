import { describe, expect, it } from 'vitest'
import { homeForRoles, safeRedirectPath } from './roleRoutes'

describe('homeForRoles', () => {
  it('homeForRoles_Executor_ReturnsExecutorRequests', () => {
    expect(homeForRoles(['Executor'])).toBe('/executor/requests')
  })

  it('homeForRoles_Verifier_ReturnsVerifierRequests', () => {
    expect(homeForRoles(['Verifier'])).toBe('/verifier/requests')
  })

  it('homeForRoles_Beneficiary_ReturnsBeneficiaryCases', () => {
    expect(homeForRoles(['Beneficiary'])).toBe('/beneficiary/cases')
  })

  it('homeForRoles_SeveralRoles_UsesFixedPriorityOrder', () => {
    expect(homeForRoles(['Beneficiary', 'Executor'])).toBe('/executor/requests')
    expect(homeForRoles(['Beneficiary', 'Verifier'])).toBe('/verifier/requests')
  })

  it('homeForRoles_RoleWithoutDedicatedPages_FallsBackToRoot', () => {
    expect(homeForRoles(['User'])).toBe('/')
    expect(homeForRoles(['Admin'])).toBe('/')
  })

  it('homeForRoles_EmptyOrMissing_FallsBackToRoot', () => {
    expect(homeForRoles([])).toBe('/')
    expect(homeForRoles(undefined)).toBe('/')
  })
})

describe('safeRedirectPath', () => {
  it('safeRedirectPath_InternalPath_ReturnsIt', () => {
    expect(safeRedirectPath('/executor/requests')).toBe('/executor/requests')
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
