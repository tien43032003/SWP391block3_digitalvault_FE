import { describe, expect, it } from 'vitest'
import { validateAllocation, validateAsset, validateBeneficiary, validateVault } from './ownerValidation'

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

describe('validateAsset', () => {
  const valid = { vaultId: '3', name: 'Sổ tiết kiệm', type: 'Bank', description: '' }

  it('validateAsset_AllFieldsValid_ReturnsNoErrors', () => {
    expect(validateAsset(valid)).toEqual({})
  })

  it('validateAsset_NoVaultSelected_AsksForVault', () => {
    expect(validateAsset({ ...valid, vaultId: '' }).vaultId).toBe('Chọn két chứa tài sản')
  })

  it('validateAsset_BlankName_AsksForName', () => {
    expect(validateAsset({ ...valid, name: '  ' }).name).toBe('Nhập tên tài sản')
  })

  it('validateAsset_NameOver100Chars_ReportsTooLong', () => {
    expect(validateAsset({ ...valid, name: 'a'.repeat(101) }).name).toBe('Tên tài sản tối đa 100 ký tự')
  })

  it('validateAsset_BlankType_AsksForType', () => {
    expect(validateAsset({ ...valid, type: '' }).type).toBe('Nhập loại tài sản')
  })

  it('validateAsset_TypeOver50Chars_ReportsTooLong', () => {
    expect(validateAsset({ ...valid, type: 'a'.repeat(51) }).type).toBe('Loại tài sản tối đa 50 ký tự')
  })

  it('validateAsset_TypeWithVietnameseAccents_RejectsNonAscii', () => {
    expect(validateAsset({ ...valid, type: 'Ngân hàng' }).type).toBe('Loại tài sản chỉ dùng chữ không dấu, số và ký hiệu thường')
  })

  it('validateAsset_DescriptionOver4000Chars_ReportsTooLong', () => {
    expect(validateAsset({ ...valid, description: 'b'.repeat(4001) }).description).toBe('Mô tả tối đa 4000 ký tự')
  })
})

describe('validateAllocation', () => {
  it('validateAllocation_WithinRemaining_ReturnsEmptyString', () => {
    expect(validateAllocation('40', 40)).toBe('')
  })

  it('validateAllocation_CommaDecimal_IsAccepted', () => {
    expect(validateAllocation('33,33', 100)).toBe('')
  })

  it.each([
    ['', 100, 'Nhập tỷ lệ phần trăm'],
    ['abc', 100, 'Tỷ lệ phải là số lớn hơn 0'],
    ['0', 100, 'Tỷ lệ phải là số lớn hơn 0'],
    ['10.123', 100, 'Tỷ lệ tối đa 2 chữ số thập phân'],
    ['41', 40, 'Chỉ còn phân bổ được tối đa 40%'],
  ])('validateAllocation_Input%s_ReturnsMessage', (value, max, message) => {
    expect(validateAllocation(value, max)).toBe(message)
  })
})

describe('validateBeneficiary', () => {
  it('validateBeneficiary_Valid_ReturnsNoErrors', () => {
    expect(validateBeneficiary({ email: 'b@example.com', allocation: '50' }, 100)).toEqual({})
  })

  it('validateBeneficiary_BadEmailAndNoAllocation_ReportsBoth', () => {
    expect(validateBeneficiary({ email: 'sai', allocation: '' }, 100)).toEqual({
      email: 'Email chưa đúng định dạng',
      allocation: 'Nhập tỷ lệ phần trăm',
    })
  })
})
