import { describe, expect, it } from 'vitest'
import { loginErrorMessage, resendErrorMessage, twoFactorErrorMessage } from './authErrors'

describe('loginErrorMessage', () => {
  it('loginErrorMessage_Status401_SaysCredentialsAreWrong', () => {
    expect(loginErrorMessage({ status: 401 })).toMatch(/email hoặc mật khẩu không đúng/i)
  })

  it('loginErrorMessage_Status429_AsksToWait', () => {
    expect(loginErrorMessage({ status: 429 })).toMatch(/quá nhiều lần/i)
  })

  it('loginErrorMessage_Status400_AsksToCheckInput', () => {
    expect(loginErrorMessage({ status: 400 })).toMatch(/kiểm tra lại/i)
  })

  it('loginErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(loginErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('loginErrorMessage_ServerError_ReturnsGenericRetryMessage', () => {
    expect(loginErrorMessage({ status: 500 })).toMatch(/thử lại/i)
  })

  it('loginErrorMessage_UnknownShape_ReturnsGenericRetryMessage', () => {
    expect(loginErrorMessage(undefined)).toMatch(/thử lại/i)
    expect(loginErrorMessage(new Error('boom'))).toMatch(/thử lại/i)
  })

  it('loginErrorMessage_Status403_DoesNotLeakBackendEnglishMessage', () => {
    expect(loginErrorMessage({ status: 403, message: 'Account unavailable.' })).not.toMatch(/account unavailable/i)
  })
})

describe('twoFactorErrorMessage', () => {
  it('twoFactorErrorMessage_Status400_SaysCodeWrongOrExpired', () => {
    expect(twoFactorErrorMessage({ status: 400 })).toMatch(/không đúng hoặc đã hết hạn/i)
  })

  it('twoFactorErrorMessage_Status429_AsksToWait', () => {
    expect(twoFactorErrorMessage({ status: 429 })).toMatch(/quá nhiều lần/i)
  })

  it('twoFactorErrorMessage_Status409_AsksToLoginAgain', () => {
    expect(twoFactorErrorMessage({ status: 409 })).toMatch(/đăng nhập lại/i)
  })

  it('twoFactorErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(twoFactorErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('twoFactorErrorMessage_Other_ReturnsGenericRetryMessage', () => {
    expect(twoFactorErrorMessage({ status: 500, message: 'Invalid or expired' })).toMatch(/thử lại/i)
    expect(twoFactorErrorMessage({ status: 500, message: 'Invalid or expired' })).not.toMatch(/invalid/i)
  })
})

describe('resendErrorMessage', () => {
  it('resendErrorMessage_Status429_AsksToWaitAMinute', () => {
    expect(resendErrorMessage({ status: 429 })).toMatch(/đợi khoảng 1 phút/i)
  })

  it('resendErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(resendErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('resendErrorMessage_Other_ReturnsGenericMessage', () => {
    expect(resendErrorMessage({ status: 500 })).toMatch(/không gửi lại được/i)
  })
})
