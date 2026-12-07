import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import VaultDetailPage from './VaultDetailPage'

vi.mock('../../api/ownerApi')

const vault = { vaultId: 3, name: 'Két gia đình', description: 'Tài sản chung', status: 'Active' }
const bank = { assetId: 7, name: 'Sổ tiết kiệm', type: 'Bank', description: null, status: 'Active', documents: [] }
const page = (items) => ({ page: 1, pageSize: 20, items })
const apiError = (status) => Object.assign(new Error('x'), { status, response: { data: {} } })

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/owner/vaults/3']}>
      <Routes>
        <Route path="/owner/vaults/:vaultId" element={<VaultDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )

// Phần giấy tờ và người thi hành gọi API riêng
vi.mock('../../api/workspaceApi', async (importOriginal) => ({
  ...(await importOriginal()),
  get: async () => ({ items: [] }),
  getOptional: async () => null,
  post: vi.fn(),
}))

describe('VaultDetailPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.getVault.mockResolvedValue(vault)
    ownerApi.listAssets.mockResolvedValue(page([bank]))
  })

  it('render_WhileLoading_ShowsStatusMessage', () => {
    ownerApi.getVault.mockImplementation(() => new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(/đang tải/i)
  })

  it('render_AfterLoad_ShowsVaultAndOnlyItsAssets', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Két gia đình' })).toBeInTheDocument()
    expect(screen.getByText('Tài sản chung')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Sổ tiết kiệm' })).toHaveAttribute('href', '/owner/assets/7')
    expect(ownerApi.listAssets).toHaveBeenCalledWith({ vaultId: 3, page: 1, pageSize: 20 })
    expect(screen.getByRole('link', { name: /quay lại danh sách két/i })).toHaveAttribute('href', '/owner/vaults')
  })

  it('render_NoAssets_ShowsEmptyMessage', async () => {
    ownerApi.listAssets.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByText(/két này chưa có tài sản/i)).toBeInTheDocument()
  })

  it('render_VaultNotFound_ShowsErrorAndBackLink', async () => {
    ownerApi.getVault.mockRejectedValue(apiError(404))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/không tìm thấy/i)
    expect(screen.getByRole('link', { name: /quay lại danh sách két/i })).toBeInTheDocument()
  })

  it('render_ClosedVault_HasNoAddButton', async () => {
    ownerApi.getVault.mockResolvedValue({ ...vault, status: 'Closed' })
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Két gia đình' })

    expect(screen.queryByRole('button', { name: 'Thêm tài sản' })).not.toBeInTheDocument()
  })

  it('addAsset_ValidForm_CreatesInThisVaultAndReloads', async () => {
    ownerApi.createAsset.mockResolvedValue(bank)
    renderPage()
    await screen.findByRole('link', { name: 'Sổ tiết kiệm' })
    await userEvent.click(screen.getByRole('button', { name: 'Thêm tài sản' }))
    const form = screen.getByRole('form', { name: 'Thêm tài sản' })

    expect(within(form).queryByLabelText('Két chứa')).not.toBeInTheDocument()
    await userEvent.type(within(form).getByLabelText('Tên tài sản'), 'Ví BTC')
    await userEvent.type(within(form).getByLabelText('Loại tài sản'), 'Crypto')
    await userEvent.click(within(form).getByRole('button', { name: 'Lưu tài sản' }))

    expect(ownerApi.createAsset).toHaveBeenCalledWith({ vaultId: 3, name: 'Ví BTC', type: 'Crypto', description: null })
    expect(await screen.findByText(/đã thêm tài sản "Ví BTC"/i)).toBeInTheDocument()
    expect(ownerApi.listAssets).toHaveBeenCalledTimes(2)
  })
})
