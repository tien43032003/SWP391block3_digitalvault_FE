import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import { clearActiveKey, generateKeyPair, getActiveKey } from '../../utils/signingKey'
import SigningKeyPage from './SigningKeyPage'

vi.mock('../../api/workspaceApi')

describe('SigningKeyPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    clearActiveKey()
    URL.createObjectURL = vi.fn(() => 'blob:khoa')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => clearActiveKey())

  it('render_NoKeyRegistered_ShowsNotRegisteredState', async () => {
    workspaceApi.get.mockResolvedValue('')
    render(<SigningKeyPage />)

    expect(await screen.findByText(/Chưa đăng ký khóa ký số/)).toBeInTheDocument()
    expect(workspaceApi.get).toHaveBeenCalledWith('/signing-keys/current')
  })

  it('render_KeyRegistered_ShowsRegistrationDate', async () => {
    workspaceApi.get.mockResolvedValue({ keyId: 1, publicKeyPem: 'x', createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)

    expect(await screen.findByText(/Đã đăng ký khóa ký số/)).toBeInTheDocument()
  })

  it('create_Click_RegistersPublicKeyOnlyAndOffersPrivateKeyDownload', async () => {
    workspaceApi.get.mockResolvedValue('')
    workspaceApi.post.mockResolvedValue({ keyId: 1, publicKeyPem: 'x', createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tạo khóa ký mới' }))

    expect(await screen.findByRole('button', { name: 'Tải khóa bí mật (.pem)' })).toBeInTheDocument()
    const [path, body] = workspaceApi.post.mock.calls[0]
    expect(path).toBe('/signing-keys')
    expect(Object.keys(body)).toEqual(['publicKeyPem'])
    expect(body.publicKeyPem).toContain('BEGIN PUBLIC KEY')
    expect(getActiveKey()).not.toBeNull()
  })

  it('create_RegisterFails_ShowsErrorAndNoDownload', async () => {
    workspaceApi.get.mockResolvedValue('')
    workspaceApi.post.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    render(<SigningKeyPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tạo khóa ký mới' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tải khóa bí mật (.pem)' })).not.toBeInTheDocument()
    expect(getActiveKey()).toBeNull()
  })

  it('loadKey_MatchingPrivateKey_ActivatesSigning', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue({ keyId: 1, publicKeyPem, createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)

    await userEvent.upload(await screen.findByLabelText('Nạp khóa bí mật (.pem)'), new File([privateKeyPem], 'khoa.pem'))

    expect(await screen.findByRole('dialog', { name: 'Bạn đã ký số' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText(/Đang dùng khóa này để ký tự động/)).toBeInTheDocument()
    expect(getActiveKey()).not.toBeNull()
  })

  it('loadKey_PrivateKeyOfAnotherPair_RejectsIt', async () => {
    const registered = await generateKeyPair()
    const other = await generateKeyPair()
    workspaceApi.get.mockResolvedValue({ keyId: 1, publicKeyPem: registered.publicKeyPem, createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)

    await userEvent.upload(await screen.findByLabelText('Nạp khóa bí mật (.pem)'), new File([other.privateKeyPem], 'khac.pem'))

    expect(await screen.findByRole('alert', {}, { timeout: 5000 })).toHaveTextContent('không khớp')
    expect(getActiveKey()).toBeNull()
  })

  it('loadKey_NotAKeyFile_ShowsInvalidMessage', async () => {
    const { publicKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue({ keyId: 1, publicKeyPem, createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)

    await userEvent.upload(await screen.findByLabelText('Nạp khóa bí mật (.pem)'), new File(['rac'], 'rac.pem'))

    expect(await screen.findByRole('alert', {}, { timeout: 5000 })).toHaveTextContent('Tệp khóa bí mật không hợp lệ')
  })

  it('unload_ActiveKey_RemovesItFromMemory', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue({ keyId: 1, publicKeyPem, createdAt: '2026-12-09T05:00:00Z' })
    render(<SigningKeyPage />)
    await userEvent.upload(await screen.findByLabelText('Nạp khóa bí mật (.pem)'), new File([privateKeyPem], 'khoa.pem'))
    await userEvent.click(await screen.findByRole('button', { name: 'Gỡ khóa khỏi bộ nhớ' }))

    expect(getActiveKey()).toBeNull()
  })
})
