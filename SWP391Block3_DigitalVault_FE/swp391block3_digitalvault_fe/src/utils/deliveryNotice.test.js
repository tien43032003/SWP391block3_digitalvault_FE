import { describe, expect, it } from 'vitest'
import { deliveryNotice } from './deliveryNotice'

describe('deliveryNotice', () => {
  it('deliveryNotice_Result_NamesZipAndMaskedEmail', () => {
    const text = deliveryNotice({ zipFileName: 'so-do.zip', sentTo: 'a***@gmail.com' })

    expect(text).toContain('so-do.zip')
    expect(text).toContain('a***@gmail.com')
    expect(text).toContain('mật khẩu')
  })

  it('deliveryNotice_SignatureInvalid_Warns', () => {
    expect(deliveryNotice({ zipFileName: 'a.zip', sentTo: 'a***@x.com', signatureValid: false })).toContain('chữ ký')
  })

  it('deliveryNotice_SignatureValid_DoesNotWarn', () => {
    expect(deliveryNotice({ zipFileName: 'a.zip', sentTo: 'a***@x.com', signatureValid: true })).not.toContain('không hợp lệ')
  })
})
