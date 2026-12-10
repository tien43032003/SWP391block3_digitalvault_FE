import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import * as workspaceApi from '../../api/workspaceApi'
import AssetDetailPage from './AssetDetailPage'

vi.mock('../../api/ownerApi')
vi.mock('../../api/workspaceApi', async (importOriginal) => ({
  ...(await importOriginal()),
  get: vi.fn().mockResolvedValue({ items: [] }),
  getOptional: vi.fn().mockResolvedValue(null),
  post: vi.fn(),
}))

const apiError = (status) => Object.assign(new Error('x'), { status, response: { data: {} } })
const asset = {
  assetId: 7,
  name: 'Sổ tiết kiệm',
  type: 'Will',
  description: 'Vietcombank',
  status: 'Active',
  documents: [
    { documentId: 1, fileName: 'so.pdf', fileType: 'application/pdf', isEncrypted: true, signatureValid: true, purpose: 'Ownership' },
    { documentId: 2, fileName: 'anh.png', fileType: 'image/png', isEncrypted: false, signatureValid: false, purpose: null },
  ],
}

const renderAt = (path = '/owner/assets/7') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/owner/assets/:assetId" element={<AssetDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('AssetDetailPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.getAsset.mockResolvedValue(asset)
    // Giấy tờ giờ tải từ endpoint riêng
    workspaceApi.get.mockImplementation(async (path) => ({ items: path.endsWith('/documents') ? asset.documents : [] }))
    workspaceApi.getOptional.mockResolvedValue(null)
    ownerApi.listAllocations.mockResolvedValue({ page: 1, pageSize: 100, items: [] })
  })

  it('render_WhileLoading_ShowsStatusMessage', () => {
    ownerApi.getAsset.mockImplementation(() => new Promise(() => {}))
    renderAt()

    expect(screen.getByRole('status')).toHaveTextContent(/đang tải/i)
  })

  it('render_AfterLoad_ShowsAssetInfoAndRequestsRouteId', async () => {
    renderAt()

    expect(await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })).toBeInTheDocument()
    expect(ownerApi.getAsset).toHaveBeenCalledWith('7')
    expect(screen.getByText('Di chúc')).toBeInTheDocument()
    expect(screen.getByText('Vietcombank')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /quay lại danh sách/i })).toHaveAttribute('href', '/owner/assets')
  })

  it('render_AfterLoad_ShowsHeaderCardWithCodeAndDocumentCount', async () => {
    renderAt()

    const header = await screen.findByRole('region', { name: 'Thông tin tài sản' })
    expect(header).toHaveTextContent('AST-0007')
    expect(header).toHaveTextContent('2 giấy tờ')
    expect(within(header).getByRole('button', { name: 'Sửa' })).toBeInTheDocument()
  })

  it('openEdit_Always_ShowsFormInsideDialog', async () => {
    renderAt()

    await userEvent.click(await screen.findByRole('button', { name: 'Sửa' }))

    const dialog = screen.getByRole('dialog', { name: 'Sửa tài sản' })
    expect(within(dialog).getByRole('form', { name: 'Sửa tài sản' })).toBeInTheDocument()
  })

  it('render_WithDocuments_ListsEachWithEncryptionAndSignatureState', async () => {
    renderAt()

    const first = (await screen.findByText('so.pdf')).closest('li')
    const second = screen.getByText('anh.png').closest('li')
    expect(first).toHaveTextContent('Đã mã hoá')
    expect(first).toHaveTextContent('Chữ ký hợp lệ')
    expect(second).toHaveTextContent('Chữ ký không hợp lệ')
    expect(second).not.toHaveTextContent('Đã mã hoá')
    expect(workspaceApi.get).toHaveBeenCalledWith('/owner/assets/7/documents', { page: 1, pageSize: 20 })
  })

  it('render_ActiveAsset_OffersUploadWithoutManualSignatureField', async () => {
    renderAt()

    expect(await screen.findByRole('form', { name: 'Tải giấy tờ lên' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Chữ ký rời/)).not.toBeInTheDocument()
  })

  it('render_AfterLoad_ShowsBeneficiarySectionOfThisAsset', async () => {
    renderAt()

    expect(await screen.findByRole('heading', { name: 'Người đồng sở hữu' })).toBeInTheDocument()
    expect(ownerApi.listAllocations).toHaveBeenCalledWith(7, { page: 1, pageSize: 100 })
  })

  it('render_NoDocuments_ShowsEmptyMessage', async () => {
    workspaceApi.get.mockResolvedValue({ items: [] })
    renderAt()

    expect(await screen.findByText('Chưa có giấy tờ.')).toBeInTheDocument()
  })

  it('render_NotFound_ShowsVietnameseErrorAndBackLink', async () => {
    ownerApi.getAsset.mockRejectedValue(apiError(404))
    renderAt()

    expect(await screen.findByRole('alert')).toHaveTextContent(/không tìm thấy/i)
    expect(screen.getByRole('link', { name: /quay lại danh sách/i })).toBeInTheDocument()
  })

  describe('edit', () => {
    const openEdit = async () => {
      renderAt()
      await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })
      await userEvent.click(screen.getByRole('button', { name: 'Sửa' }))
      return screen.getByRole('form', { name: 'Sửa tài sản' })
    }

    it('openEdit_Always_PrefillsCurrentValuesWithoutVaultSelect', async () => {
      const form = await openEdit()

      expect(within(form).getByLabelText('Tên tài sản')).toHaveValue('Sổ tiết kiệm')
      expect(within(form).getByLabelText('Loại tài sản')).toHaveValue('Will')
      expect(within(form).getByLabelText('Mô tả')).toHaveValue('Vietcombank')
      expect(within(form).queryByLabelText('Két chứa')).not.toBeInTheDocument()
    })

    it('submit_ValidChange_SavesAndShowsNewName', async () => {
      ownerApi.updateAsset.mockResolvedValue({ ...asset, name: 'Sổ mới', documents: [] })
      const form = await openEdit()

      await userEvent.clear(within(form).getByLabelText('Tên tài sản'))
      await userEvent.type(within(form).getByLabelText('Tên tài sản'), 'Sổ mới')
      await userEvent.click(within(form).getByRole('button', { name: 'Lưu' }))

      expect(ownerApi.updateAsset).toHaveBeenCalledWith(7, { name: 'Sổ mới', type: 'Will', description: 'Vietcombank' })
      expect(await screen.findByRole('heading', { level: 1, name: 'Sổ mới' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Đã lưu tài sản')
    })

    it('submit_Conflict409WithVietnameseDetail_ShowsDetail', async () => {
      ownerApi.updateAsset.mockRejectedValue(Object.assign(new Error('x'), { status: 409, response: { data: { detail: 'Tài sản không còn hoạt động.' } } }))
      const form = await openEdit()

      await userEvent.click(within(form).getByRole('button', { name: 'Lưu' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Tài sản không còn hoạt động.')
    })

    it('submit_Conflict409_ExplainsHandoverLockAndKeepsForm', async () => {
      ownerApi.updateAsset.mockRejectedValue(apiError(409))
      const form = await openEdit()

      await userEvent.click(within(form).getByRole('button', { name: 'Lưu' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/hồ sơ bàn giao/i)
      expect(form).toBeInTheDocument()
    })
  })

  describe('revoke', () => {
    const askRevoke = async () => {
      renderAt()
      await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })
      await userEvent.click(screen.getByRole('button', { name: 'Thu hồi tài sản' }))
    }

    it('revoke_FirstClick_AsksForConfirmationOnly', async () => {
      await askRevoke()

      expect(screen.getByRole('group', { name: 'Xác nhận thu hồi' })).toBeInTheDocument()
      expect(ownerApi.revokeAsset).not.toHaveBeenCalled()
    })

    it('revoke_Confirm_MarksRevokedAndHidesActions', async () => {
      ownerApi.revokeAsset.mockResolvedValue()
      await askRevoke()

      await userEvent.click(screen.getByRole('button', { name: 'Xác nhận thu hồi' }))

      expect(ownerApi.revokeAsset).toHaveBeenCalledWith(7)
      expect(await screen.findByText('Đã thu hồi')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Sửa' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Thu hồi tài sản' })).not.toBeInTheDocument()
    })

    it('revoke_SubscriptionExpired_ShowsReadOnlyMessage', async () => {
      ownerApi.revokeAsset.mockRejectedValue(
        Object.assign(new Error('x'), { status: 403, response: { data: { code: 'SUBSCRIPTION_EXPIRED' } } }),
      )
      await askRevoke()

      await userEvent.click(screen.getByRole('button', { name: 'Xác nhận thu hồi' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/chỉ xem/i)
    })
  })

  it('render_LoadFails_RetryReloadsAsset', async () => {
    ownerApi.getAsset.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(asset)
    renderAt()

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })).toBeInTheDocument()
  })
})
