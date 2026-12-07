import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import AssetDetailPage from './AssetDetailPage'

vi.mock('../../api/ownerApi')

const apiError = (status) => Object.assign(new Error('x'), { status, response: { data: {} } })
const asset = {
  assetId: 7,
  name: 'Sổ tiết kiệm',
  type: 'Bank',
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
    expect(screen.getByText('Bank')).toBeInTheDocument()
    expect(screen.getByText('Vietcombank')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /quay lại danh sách/i })).toHaveAttribute('href', '/owner/assets')
  })

  it('render_WithDocuments_ListsEachWithEncryptionAndSignatureState', async () => {
    renderAt()
    await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })

    const items = within(screen.getByRole('list', { name: 'Tài liệu' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('so.pdf')).toBeInTheDocument()
    expect(within(items[0]).getByText('Đã mã hoá')).toBeInTheDocument()
    expect(within(items[0]).getByText('Chữ ký hợp lệ')).toBeInTheDocument()
    expect(within(items[1]).getByText('Chữ ký không hợp lệ')).toBeInTheDocument()
    expect(within(items[1]).queryByText('Đã mã hoá')).not.toBeInTheDocument()
  })

  it('render_NoDocuments_ShowsEmptyMessage', async () => {
    ownerApi.getAsset.mockResolvedValue({ ...asset, documents: [] })
    renderAt()

    expect(await screen.findByText(/chưa có tài liệu nào/i)).toBeInTheDocument()
  })

  it('render_NotFound_ShowsVietnameseErrorAndBackLink', async () => {
    ownerApi.getAsset.mockRejectedValue(apiError(404))
    renderAt()

    expect(await screen.findByRole('alert')).toHaveTextContent(/không tìm thấy/i)
    expect(screen.getByRole('link', { name: /quay lại danh sách/i })).toBeInTheDocument()
  })

  it('render_LoadFails_RetryReloadsAsset', async () => {
    ownerApi.getAsset.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(asset)
    renderAt()

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Sổ tiết kiệm' })).toBeInTheDocument()
  })
})
