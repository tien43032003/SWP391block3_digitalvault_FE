import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import * as workspaceApi from '../api/workspaceApi'
import { AuthContext } from '../contexts/authContextValue'
import * as keyStore from '../utils/keyStore'
import { clearActiveKey, generateKeyPair, getActiveKey, importPrivateKey, setActiveKey } from '../utils/signingKey'
import SigningGate from './SigningGate'

vi.mock('../api/workspaceApi')
vi.mock('../utils/keyStore')

const registered = (publicKeyPem) => ({ keyId: 1, publicKeyPem, createdAt: '2026-12-09T05:00:00Z' })

function renderGate(path = '/owner/assets') {
  return render(
    <AuthContext.Provider value={{ user: { userId: 7, roles: ['Owner'] } }}>
      <MemoryRouter initialEntries={[path]}>
        <SigningGate><p>Nội dung được bảo vệ</p></SigningGate>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('SigningGate', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    clearActiveKey()
    keyStore.loadKey.mockResolvedValue(null)
    keyStore.saveKey.mockResolvedValue(undefined)
    URL.createObjectURL = vi.fn(() => 'blob:khoa')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => clearActiveKey())

  it('render_NoKeyRegistered_BlocksContentAndOffersCreate', async () => {
    workspaceApi.get.mockResolvedValue('')
    renderGate()

    expect(await screen.findByRole('heading', { name: 'Cần ký số để tiếp tục' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Tạo khóa ký mới' })).toBeInTheDocument()
    expect(screen.queryByText('Nội dung được bảo vệ')).not.toBeInTheDocument()
  })

  it('render_KeyRegisteredButNotLoaded_AsksToLoadPrivateKey', async () => {
    const { publicKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue(registered(publicKeyPem))
    renderGate()

    expect(await screen.findByLabelText('Nạp khóa bí mật (.pem)')).toBeInTheDocument()
    expect(screen.queryByText('Nội dung được bảo vệ')).not.toBeInTheDocument()
  })

  it('loadKey_MatchingPrivateKey_ShowsContentAndSignedNoticeAndRemembersKey', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue(registered(publicKeyPem))
    renderGate()

    await userEvent.upload(await screen.findByLabelText('Nạp khóa bí mật (.pem)'), new File([privateKeyPem], 'khoa.pem'))

    expect(await screen.findByText('Nội dung được bảo vệ')).toBeInTheDocument()
    expect(screen.getByText('Bạn đã ký số')).toBeInTheDocument()
    expect(keyStore.saveKey).toHaveBeenCalledWith(7, expect.anything())
  })

  it('render_SavedKeyMatchesRegistered_RestoresWithoutAskingAgain', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue(registered(publicKeyPem))
    keyStore.loadKey.mockResolvedValue(await importPrivateKey(privateKeyPem))
    renderGate()

    expect(await screen.findByText('Nội dung được bảo vệ')).toBeInTheDocument()
    expect(getActiveKey()).not.toBeNull()
  })

  it('render_SavedKeyOfAnotherPair_IgnoresItAndAsksToLoad', async () => {
    const mine = await generateKeyPair()
    const other = await generateKeyPair()
    workspaceApi.get.mockResolvedValue(registered(mine.publicKeyPem))
    keyStore.loadKey.mockResolvedValue(await importPrivateKey(other.privateKeyPem))
    renderGate()

    expect(await screen.findByLabelText('Nạp khóa bí mật (.pem)')).toBeInTheDocument()
    expect(getActiveKey()).toBeNull()
  })

  it('render_KeyAlreadyActive_ShowsContentWithSignedBadge', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))
    renderGate()

    expect(await screen.findByText('Nội dung được bảo vệ')).toBeInTheDocument()
    expect(screen.getByText('Đã ký số')).toBeInTheDocument()
  })

  it('render_SigningKeyPage_IsNeverBlocked', async () => {
    workspaceApi.get.mockResolvedValue('')
    renderGate('/owner/signing-key')

    expect(await screen.findByText('Nội dung được bảo vệ')).toBeInTheDocument()
  })

  it('unload_FromBadge_BlocksContentAgainAndForgetsSavedKeys', async () => {
    const { publicKeyPem, privateKeyPem } = await generateKeyPair()
    workspaceApi.get.mockResolvedValue(registered(publicKeyPem))
    setActiveKey(await importPrivateKey(privateKeyPem))
    keyStore.clearKeys.mockResolvedValue(undefined)
    renderGate()

    await userEvent.click(await screen.findByRole('button', { name: 'Gỡ khóa' }))

    expect(await screen.findByLabelText('Nạp khóa bí mật (.pem)')).toBeInTheDocument()
    expect(keyStore.clearKeys).toHaveBeenCalled()
  })
})
