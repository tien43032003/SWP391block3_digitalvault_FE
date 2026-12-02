import { describe, expect, it } from 'vitest'
import {
  confirmRegisterErrorMessage,
  forgotErrorMessage,
  googleErrorMessage,
  loginErrorMessage,
  resetErrorMessage,
  registerErrorResult,
  resendErrorMessage,
  twoFactorErrorMessage,
} from './authErrors'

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

const apiErrorWithCode = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

describe('registerErrorResult', () => {
  it('registerErrorResult_EmailExists409_AttachesMessageToEmailField', () => {
    expect(registerErrorResult(apiErrorWithCode(409, 'EMAIL_ALREADY_EXISTS'))).toEqual({
      field: 'email',
      message: 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.',
    })
  })

  it('registerErrorResult_OtherConflict409_ReturnsGeneralMessageWithoutField', () => {
    const result = registerErrorResult(apiErrorWithCode(409, 'PHONE_ALREADY_EXISTS'))

    expect(result.field).toBeUndefined()
    expect(result.message).toMatch(/đã được đăng ký/i)
  })

  it('registerErrorResult_Status429_AsksToWaitAMinute', () => {
    expect(registerErrorResult({ status: 429 }).message).toMatch(/đợi khoảng 1 phút/i)
  })

  it('registerErrorResult_Status503_SaysEmailNotSent', () => {
    expect(registerErrorResult({ status: 503 }).message).toMatch(/chưa gửi được email/i)
  })

  it('registerErrorResult_Status400_AsksToCheckFields', () => {
    expect(registerErrorResult({ status: 400 }).message).toMatch(/kiểm tra lại/i)
  })

  it('registerErrorResult_NoStatus_ReportsConnectionProblem', () => {
    expect(registerErrorResult({ status: null }).message).toMatch(/không kết nối được/i)
  })

  it('registerErrorResult_Other_ReturnsGenericMessageWithoutBackendText', () => {
    const result = registerErrorResult({ status: 500, message: 'Invalid registration input.' })

    expect(result.message).toMatch(/thử lại/i)
    expect(result.message).not.toMatch(/invalid/i)
  })
})

describe('confirmRegisterErrorMessage', () => {
  it('confirmRegisterErrorMessage_Status400_SaysCodeWrongOrExpired', () => {
    expect(confirmRegisterErrorMessage({ status: 400 })).toMatch(/không đúng hoặc đã hết hạn/i)
  })

  it('confirmRegisterErrorMessage_Status409_SaysAccountAlreadyExists', () => {
    expect(confirmRegisterErrorMessage({ status: 409 })).toMatch(/đã được đăng ký/i)
  })

  it('confirmRegisterErrorMessage_Status429_AsksToWait', () => {
    expect(confirmRegisterErrorMessage({ status: 429 })).toMatch(/quá nhiều lần/i)
  })

  it('confirmRegisterErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(confirmRegisterErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('confirmRegisterErrorMessage_Other_ReturnsGenericRetryMessage', () => {
    expect(confirmRegisterErrorMessage({ status: 500 })).toMatch(/thử lại/i)
  })
})

describe('forgotErrorMessage', () => {
  it('forgotErrorMessage_Status429_AsksToWaitAMinute', () => {
    expect(forgotErrorMessage({ status: 429 })).toMatch(/đợi khoảng 1 phút/i)
  })

  it('forgotErrorMessage_Status503_SaysEmailNotSent', () => {
    expect(forgotErrorMessage({ status: 503 })).toMatch(/chưa gửi được email/i)
  })

  it('forgotErrorMessage_Status400_AsksToCheckEmail', () => {
    expect(forgotErrorMessage({ status: 400 })).toMatch(/kiểm tra lại email/i)
  })

  it('forgotErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(forgotErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('forgotErrorMessage_Other_ReturnsGenericMessageWithoutBackendText', () => {
    const message = forgotErrorMessage({ status: 500, message: 'Email không hợp lệ.' })

    expect(message).toMatch(/thử lại/i)
    expect(message).not.toMatch(/không hợp lệ/i)
  })

  it('forgotErrorMessage_AnyStatus_NeverRevealsWhetherEmailExists', () => {
    ;[400, 404, 409, 429, 500, 503, null].forEach((status) => {
      expect(forgotErrorMessage({ status })).not.toMatch(/không tồn tại|chưa đăng ký|không có tài khoản/i)
    })
  })
})

describe('resetErrorMessage', () => {
  it('resetErrorMessage_Status400_SaysCodeWrongOrExpired', () => {
    expect(resetErrorMessage({ status: 400 })).toMatch(/không đúng hoặc đã hết hạn/i)
  })

  it('resetErrorMessage_Status429_AsksToWait', () => {
    expect(resetErrorMessage({ status: 429 })).toMatch(/quá nhiều lần/i)
  })

  it('resetErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(resetErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('resetErrorMessage_Other_ReturnsGenericRetryMessage', () => {
    expect(resetErrorMessage({ status: 500 })).toMatch(/thử lại/i)
  })
})

describe('googleErrorMessage', () => {
  it('googleErrorMessage_Status400_SaysSessionExpiredAndAsksToRetry', () => {
    expect(googleErrorMessage({ status: 400 })).toMatch(/hết hạn hoặc không hợp lệ/i)
  })

  it('googleErrorMessage_Status409_SaysAccountChanged', () => {
    expect(googleErrorMessage({ status: 409 })).toMatch(/đã thay đổi/i)
  })

  it('googleErrorMessage_Status429_AsksToWait', () => {
    expect(googleErrorMessage({ status: 429 })).toMatch(/quá nhiều lần/i)
  })

  it('googleErrorMessage_Status503_SaysGoogleUnavailable', () => {
    expect(googleErrorMessage({ status: 503 })).toMatch(/chưa dùng được/i)
  })

  it('googleErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(googleErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('googleErrorMessage_Other_ReturnsGenericMessageWithoutBackendText', () => {
    const message = googleErrorMessage({ status: 500, message: 'Google account changed. Start sign-in again.' })

    expect(message).toMatch(/thử lại/i)
    expect(message).not.toMatch(/google account/i)
  })
})
