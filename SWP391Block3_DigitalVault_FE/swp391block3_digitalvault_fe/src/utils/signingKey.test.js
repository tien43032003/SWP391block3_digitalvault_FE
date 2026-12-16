import { afterEach, describe, expect, it } from 'vitest'
import {
  attachSignature, clearActiveKey, generateKeyPair, getActiveKey, importPrivateKey,
  importPublicKey, setActiveKey, signBytes, verifyBytes,
} from './signingKey'

const bytes = (text) => new TextEncoder().encode(text)

describe('signingKey', () => {
  afterEach(() => clearActiveKey())

  it('generateKeyPair_Always_ReturnsPemKeysWithExpectedLabels', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()

    expect(publicKeyPem).toMatch(/^-----BEGIN PUBLIC KEY-----\n[\s\S]+\n-----END PUBLIC KEY-----$/)
    expect(privateKeyPem).toMatch(/^-----BEGIN PRIVATE KEY-----\n[\s\S]+\n-----END PRIVATE KEY-----$/)
  })

  it('signBytes_WithImportedKeys_ProducesSignatureThatVerifies', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    const privateKey = await importPrivateKey(privateKeyPem)
    const publicKey = await importPublicKey(publicKeyPem)

    const signature = await signBytes(privateKey, bytes('noi dung'))

    expect(await verifyBytes(publicKey, bytes('noi dung'), signature)).toBe(true)
    expect(await verifyBytes(publicKey, bytes('noi dung khac'), signature)).toBe(false)
  })

  it('importPrivateKey_InvalidPem_Throws', async () => {
    await expect(importPrivateKey('khong phai pem')).rejects.toThrow('Tệp khóa bí mật không hợp lệ')
  })

  it('importPrivateKey_PublicKeyPem_Throws', async () => {
    const { publicKeyPem } = await generateKeyPair()

    await expect(importPrivateKey(publicKeyPem)).rejects.toThrow('Tệp khóa bí mật không hợp lệ')
  })

  it('attachSignature_NoActiveKeyAndUserChoseSigFile_KeepsTheirFile', async () => {
    const form = new FormData()
    form.set('File', new File(['abc'], 'a.txt'))
    form.set('Signature', new File(['tay'], 'tu-chon.sig'))

    await attachSignature(form)

    expect(form.get('Signature').name).toBe('tu-chon.sig')
  })

  it('attachSignature_NoActiveKey_LeavesFormUntouched', async () => {
    const form = new FormData()
    form.set('File', new File(['abc'], 'a.txt'))

    await attachSignature(form)

    expect(form.get('Signature')).toBeNull()
  })

  it('attachSignature_ActiveKeyAndEmptySignature_AddsSignatureOfFile', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    const form = new FormData()
    form.set('File', new File(['abc'], 'a.txt'))
    form.set('Signature', new File([], ''))

    await attachSignature(form)

    const signature = form.get('Signature')
    expect(signature.name).toBe('a.txt.sig')
    const sigBytes = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(new Uint8Array(r.result)); r.readAsArrayBuffer(signature) })
    expect(await verifyBytes(await importPublicKey(publicKeyPem), bytes('abc'), sigBytes)).toBe(true)
  })

  it('attachSignature_ActiveKeyAndUserChoseSigFile_ReplacesItWithOwnSignature', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    const form = new FormData()
    form.set('File', new File(['abc'], 'a.txt'))
    form.set('Signature', new File(['tay'], 'tu-chon.sig'))

    await attachSignature(form)

    expect(form.get('Signature').name).toBe('a.txt.sig')
  })

  it('attachSignature_EvidenceFieldOnly_SignsEvidence', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    const form = new FormData()
    form.set('Evidence', new File(['ev'], 'bang-chung.pdf'))

    await attachSignature(form)

    expect(form.get('Signature').name).toBe('bang-chung.pdf.sig')
  })

  it('attachSignature_NoFileChosen_DoesNotSign', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    const form = new FormData()
    form.set('File', new File([], ''))

    await attachSignature(form)

    expect(form.get('Signature')).toBeNull()
  })

  it('clearActiveKey_AfterSet_RemovesKey', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    clearActiveKey()

    expect(getActiveKey()).toBeNull()
  })
})
