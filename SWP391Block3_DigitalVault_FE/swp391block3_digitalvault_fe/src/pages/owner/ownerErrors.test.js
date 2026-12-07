import { describe, expect, it } from 'vitest'
import { isSubscriptionExpired, ownerErrorMessage } from './ownerErrors'

const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

describe('isSubscriptionExpired', () => {
  it('isSubscriptionExpired_Forbidden403WithExpiredCode_ReturnsTrue', () => {
    expect(isSubscriptionExpired(apiError(403, 'SUBSCRIPTION_EXPIRED'))).toBe(true)
  })

  it('isSubscriptionExpired_Forbidden403WithOtherCode_ReturnsFalse', () => {
    expect(isSubscriptionExpired(apiError(403, 'OTHER'))).toBe(false)
    expect(isSubscriptionExpired(apiError(403))).toBe(false)
  })

  it('isSubscriptionExpired_AnythingElse_ReturnsFalse', () => {
    expect(isSubscriptionExpired(apiError(500, 'SUBSCRIPTION_EXPIRED'))).toBe(false)
    expect(isSubscriptionExpired(undefined)).toBe(false)
  })
})

describe('ownerErrorMessage', () => {
  it('ownerErrorMessage_SubscriptionExpired_ExplainsReadOnlyMode', () => {
    expect(ownerErrorMessage(apiError(403, 'SUBSCRIPTION_EXPIRED'))).toMatch(/hết hạn.*chỉ xem/i)
  })

  it('ownerErrorMessage_OtherForbidden_SaysNoPermission', () => {
    expect(ownerErrorMessage(apiError(403))).toMatch(/không có quyền/i)
  })

  it('ownerErrorMessage_Status400_AsksToCheckFields', () => {
    expect(ownerErrorMessage(apiError(400))).toMatch(/kiểm tra lại/i)
  })

  it('ownerErrorMessage_Status404_SaysNotFound', () => {
    expect(ownerErrorMessage(apiError(404))).toMatch(/không tìm thấy/i)
  })

  it('ownerErrorMessage_Status409_AsksToReload', () => {
    expect(ownerErrorMessage(apiError(409))).toMatch(/tải lại/i)
  })

  it('ownerErrorMessage_NoStatus_ReportsConnectionProblem', () => {
    expect(ownerErrorMessage({ status: null })).toMatch(/không kết nối được/i)
  })

  it('ownerErrorMessage_Other_ReturnsGenericMessageWithoutBackendText', () => {
    const message = ownerErrorMessage({ status: 500, message: 'Operation could not be completed.' })

    expect(message).toMatch(/thử lại/i)
    expect(message).not.toMatch(/operation/i)
  })
})

describe('ownerErrorMessage với lý do từ BE', () => {
  it('ownerErrorMessage_Status503WithVietnameseDetail_ShowsDetail', () => {
    const error = Object.assign(new Error('x'), { status: 503, response: { data: { detail: 'Hiện chưa có người thi hành phù hợp.' } } })

    expect(ownerErrorMessage(error)).toBe('Hiện chưa có người thi hành phù hợp.')
  })
})
