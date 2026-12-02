import { describe, expect, it } from 'vitest'
import { validateLogin, validateOtp } from './authValidation'

describe('validateLogin', () => {
  it('validateLogin_ValidInput_ReturnsNoErrors', () => {
    expect(validateLogin({ email: 'an@example.com', password: 'abc' })).toEqual({})
  })

  it('validateLogin_EmptyEmail_AsksForEmail', () => {
    expect(validateLogin({ email: '', password: 'abc' })).toEqual({ email: 'Nhập email' })
  })

  it('validateLogin_WhitespaceOnlyEmail_AsksForEmail', () => {
    expect(validateLogin({ email: '   ', password: 'abc' }).email).toBe('Nhập email')
  })

  it('validateLogin_MalformedEmail_ReportsFormat', () => {
    expect(validateLogin({ email: 'khong-phai-email', password: 'abc' }).email).toBe('Email chưa đúng định dạng')
  })

  it('validateLogin_EmptyPassword_AsksForPassword', () => {
    expect(validateLogin({ email: 'an@example.com', password: '' })).toEqual({ password: 'Nhập mật khẩu' })
  })

  it('validateLogin_BothInvalid_ReportsBoth', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Nhập email', password: 'Nhập mật khẩu' })
  })

  it('validateLogin_EmailWithSurroundingSpaces_IsAccepted', () => {
    expect(validateLogin({ email: '  an@example.com  ', password: 'abc' })).toEqual({})
  })
})

describe('validateOtp', () => {
  it('validateOtp_SixDigits_ReturnsNoError', () => {
    expect(validateOtp('123456')).toBeUndefined()
  })

  it('validateOtp_Empty_AsksToEnterCode', () => {
    expect(validateOtp('')).toBe('Nhập mã xác thực')
  })

  it('validateOtp_FewerThanSixDigits_AsksForExactlySixDigits', () => {
    expect(validateOtp('12345')).toBe('Mã gồm đúng 6 chữ số')
  })

  it('validateOtp_ContainsLetters_AsksForExactlySixDigits', () => {
    expect(validateOtp('12a456')).toBe('Mã gồm đúng 6 chữ số')
  })
})
