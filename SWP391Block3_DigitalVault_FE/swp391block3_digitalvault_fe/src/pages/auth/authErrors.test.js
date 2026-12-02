import { describe, expect, it } from 'vitest'
import { loginErrorMessage } from './authErrors'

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
