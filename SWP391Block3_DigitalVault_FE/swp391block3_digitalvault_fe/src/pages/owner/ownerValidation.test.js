import { describe, expect, it } from 'vitest'
import { validateVault } from './ownerValidation'

describe('validateVault', () => {
  it('validateVault_NameOnly_ReturnsNoErrors', () => {
    expect(validateVault({ name: 'Két gia đình', description: '' })).toEqual({})
  })

  it('validateVault_BlankName_AsksForName', () => {
    expect(validateVault({ name: '   ', description: '' })).toEqual({ name: 'Nhập tên két' })
  })

  it('validateVault_NameOver100Chars_ReportsTooLong', () => {
    expect(validateVault({ name: 'a'.repeat(101), description: '' }).name).toBe('Tên két tối đa 100 ký tự')
  })

  it('validateVault_NameExactly100Chars_IsAccepted', () => {
    expect(validateVault({ name: 'a'.repeat(100), description: '' })).toEqual({})
  })

  it('validateVault_DescriptionOver500Chars_ReportsTooLong', () => {
    expect(validateVault({ name: 'A', description: 'b'.repeat(501) }).description).toBe('Mô tả tối đa 500 ký tự')
  })

  it('validateVault_MissingDescription_IsAccepted', () => {
    expect(validateVault({ name: 'A' })).toEqual({})
  })
})
