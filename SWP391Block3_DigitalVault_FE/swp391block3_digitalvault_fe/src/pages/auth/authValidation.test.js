import { describe, expect, it } from 'vitest'
import { validateForgot, validateLogin, validateOtp, validateRegister, validateReset } from './authValidation'

describe('validateForgot', () => {
  it('validateForgot_ValidEmail_ReturnsNoErrors', () => {
    expect(validateForgot({ email: 'an@example.com' })).toEqual({})
  })

  it('validateForgot_EmptyEmail_AsksForEmail', () => {
    expect(validateForgot({ email: '   ' })).toEqual({ email: 'Nhập email' })
  })

  it('validateForgot_MalformedEmail_ReportsFormat', () => {
    expect(validateForgot({ email: 'khong-phai-email' })).toEqual({ email: 'Email chưa đúng định dạng' })
  })
})

describe('validateReset', () => {
  const valid = { code: '123456', newPassword: 'MatKhauMoiDai1', confirmPassword: 'MatKhauMoiDai1' }

  it('validateReset_ValidInput_ReturnsNoErrors', () => {
    expect(validateReset(valid)).toEqual({})
  })

  it('validateReset_EmptyForm_ReportsEveryField', () => {
    expect(validateReset({ code: '', newPassword: '', confirmPassword: '' })).toEqual({
      code: 'Nhập mã xác thực',
      newPassword: 'Nhập mật khẩu mới',
      confirmPassword: 'Nhập lại mật khẩu mới',
    })
  })

  it('validateReset_CodeNotSixDigits_ReportsCodeError', () => {
    expect(validateReset({ ...valid, code: '12345' }).code).toBe('Mã gồm đúng 6 chữ số')
  })

  it('validateReset_PasswordShorterThan12_ReportsMinimumLength', () => {
    const errors = validateReset({ ...valid, newPassword: 'ngan1234567', confirmPassword: 'ngan1234567' })

    expect(errors.newPassword).toBe('Mật khẩu cần tối thiểu 12 ký tự')
  })

  it('validateReset_ConfirmDiffers_ReportsMismatch', () => {
    expect(validateReset({ ...valid, confirmPassword: 'KhacHoanToan12' }).confirmPassword).toBe(
      'Mật khẩu nhập lại chưa khớp',
    )
  })
})

const validRegister = {
  fullName: 'Nguyễn Văn An',
  email: 'an@example.com',
  password: 'MatKhauDai123',
  confirmPassword: 'MatKhauDai123',
}

describe('validateRegister', () => {
  it('validateRegister_ValidInput_ReturnsNoErrors', () => {
    expect(validateRegister(validRegister)).toEqual({})
  })

  it('validateRegister_EmptyForm_ReportsEveryField', () => {
    expect(validateRegister({ fullName: '', email: '', password: '', confirmPassword: '' })).toEqual({
      fullName: 'Nhập họ tên',
      email: 'Nhập email',
      password: 'Nhập mật khẩu',
      confirmPassword: 'Nhập lại mật khẩu',
    })
  })

  it('validateRegister_BlankFullName_AsksForName', () => {
    expect(validateRegister({ ...validRegister, fullName: '   ' }).fullName).toBe('Nhập họ tên')
  })

  it('validateRegister_FullNameOver100Chars_ReportsTooLong', () => {
    expect(validateRegister({ ...validRegister, fullName: 'a'.repeat(101) }).fullName).toBe('Họ tên tối đa 100 ký tự')
  })

  it('validateRegister_MalformedEmail_ReportsFormat', () => {
    expect(validateRegister({ ...validRegister, email: 'khong-phai-email' }).email).toBe('Email chưa đúng định dạng')
  })

  it('validateRegister_PasswordShorterThan12_ReportsMinimumLength', () => {
    const errors = validateRegister({ ...validRegister, password: 'ngan1234567', confirmPassword: 'ngan1234567' })

    expect(errors.password).toBe('Mật khẩu cần tối thiểu 12 ký tự')
  })

  it('validateRegister_PasswordExactly12_IsAccepted', () => {
    const errors = validateRegister({ ...validRegister, password: 'a'.repeat(12), confirmPassword: 'a'.repeat(12) })

    expect(errors.password).toBeUndefined()
  })

  it('validateRegister_ConfirmDiffers_ReportsMismatch', () => {
    expect(validateRegister({ ...validRegister, confirmPassword: 'KhacHoanToan1' }).confirmPassword).toBe(
      'Mật khẩu nhập lại chưa khớp',
    )
  })

  it('validateRegister_PasswordWithSpaces_IsNotTrimmed', () => {
    const errors = validateRegister({ ...validRegister, password: ' '.repeat(12), confirmPassword: ' '.repeat(12) })

    expect(errors.password).toBeUndefined()
  })
})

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
