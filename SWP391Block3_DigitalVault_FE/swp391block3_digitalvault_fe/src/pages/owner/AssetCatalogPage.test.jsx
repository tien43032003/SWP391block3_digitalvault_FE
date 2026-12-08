import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import * as workspaceApi from '../../api/workspaceApi'
import AssetCatalogPage from './AssetCatalogPage'

vi.mock('../../api/ownerApi')
vi.mock('../../api/workspaceApi', () => ({ getOptional: vi.fn() }))

const vault = { vaultId: 3, name: 'Két gia đình', description: 'Tài sản chung', status: 'Active' }
const old = { vaultId: 4, name: 'Két cũ', description: null, status: 'Closed' }
const bank = {
  assetId: 7, name: 'Sổ tiết kiệm', type: 'Bank', description: 'Sổ ngân hàng', status: 'Active',
  documents: [{ documentId: 1, fileName: 'so.pdf', isEncrypted: true }],
}
const coin = { assetId: 8, name: 'Ví lạnh', type: 'Crypto', description: null, status: 'Active', documents: [] }
const page = (items) => ({ page: 1, pageSize: 100, items })
const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

function Location() {
  return <p>Đang ở {useLocation().pathname}</p>
}

function renderPage(path = '/owner/assets') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/owner/assets" element={<AssetCatalogPage />} />
        <Route path="*" element={<Location />} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const stat = (name) => screen.getByRole('group', { name })
const card = (name) => screen.getByRole('article', { name })

beforeEach(() => {
  vi.resetAllMocks()
  ownerApi.listVaults.mockResolvedValue(page([vault]))
  ownerApi.listAssets.mockResolvedValue(page([bank, coin]))
  ownerApi.listAllocations.mockImplementation(async (assetId) =>
    page(assetId === 7
      ? [
          { assignmentId: 1, beneficiaryId: 9, fullName: 'Trần B', relationship: 'Child', status: 'Active' },
          { assignmentId: 2, beneficiaryId: 10, fullName: 'Lê C', relationship: 'Spouse', status: 'Revoked' },
        ]
      : []),
  )
  workspaceApi.getOptional.mockResolvedValue(null)
})

describe('AssetCatalogPage', () => {
  it('render_WhileLoading_ShowsStatus', () => {
    ownerApi.listVaults.mockReturnValue(new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(/đang tải/i)
  })

  it('render_LoadFails_ShowsErrorAndRetries', async () => {
    ownerApi.listVaults.mockRejectedValueOnce(apiError(null))
    const user = renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được')
    await user.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Két gia đình' })).toBeInTheDocument()
  })

  it('render_NoVault_OffersToCreateFirstVault', async () => {
    ownerApi.listVaults.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByRole('button', { name: 'Tạo kho đầu tiên' })).toBeInTheDocument()
  })

  it('render_VaultWithAssets_ShowsBannerStatsAndCards', async () => {
    renderPage()

    const banner = await screen.findByRole('region', { name: 'Thông tin kho' })
    expect(within(banner).getByRole('heading', { level: 1, name: 'Két gia đình' })).toBeInTheDocument()
    expect(within(banner).getByRole('link', { name: 'Điểm danh ngay' })).toHaveAttribute('href', '/owner/proof-of-life')
    expect(await screen.findByRole('group', { name: 'Tổng tài sản số' })).toHaveTextContent('02')
    expect(stat('Người thụ hưởng')).toHaveTextContent('01')
    expect(stat('Giấy tờ đính kèm')).toHaveTextContent('01/02')
    expect(await within(stat('Digital Executor')).findByRole('link', { name: 'Gán người thi hành' })).toHaveAttribute('href', '/owner/executor?vault=3')
    expect(card('Sổ tiết kiệm')).toHaveTextContent('Trần B (Con)')
    expect(card('Sổ tiết kiệm')).not.toHaveTextContent('Lê C')
    expect(card('Sổ tiết kiệm')).toHaveTextContent('so.pdf')
    expect(card('Ví lạnh')).toHaveTextContent('Chưa phân quyền')
    expect(within(card('Ví lạnh')).getByRole('link', { name: 'Xem chi tiết' })).toHaveAttribute('href', '/owner/assets/8')
    expect(ownerApi.listAssets).toHaveBeenCalledWith({ vaultId: 3, page: 1, pageSize: 100 })
  })

  it('render_AssignedExecutor_ShowsNameInStat', async () => {
    workspaceApi.getOptional.mockResolvedValue({ fullName: 'Phạm D', status: 'Active' })
    renderPage()

    expect(await screen.findByText('Phạm D')).toBeInTheDocument()
    expect(workspaceApi.getOptional).toHaveBeenCalledWith('/owner/vaults/3/executor')
  })

  it('search_ByBeneficiaryName_KeepsOnlyMatchingCard', async () => {
    const user = renderPage()

    await user.type(await screen.findByRole('searchbox', { name: 'Tìm kiếm tài sản' }), 'trần')

    expect(card('Sổ tiết kiệm')).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Ví lạnh' })).not.toBeInTheDocument()
  })

  it('filter_ByTypeTab_ShowsOnlyThatType', async () => {
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Crypto (1)' }))

    expect(card('Ví lạnh')).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Sổ tiết kiệm' })).not.toBeInTheDocument()
  })

  it('paginate_MoreThanFourAssets_ShowsSecondPage', async () => {
    ownerApi.listAssets.mockResolvedValue(
      page([1, 2, 3, 4, 5].map((n) => ({ ...coin, assetId: n, name: `Tài sản ${n}` }))),
    )
    const user = renderPage()

    await screen.findByRole('article', { name: 'Tài sản 1' })
    expect(screen.queryByRole('article', { name: 'Tài sản 5' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Trang sau' }))

    expect(card('Tài sản 5')).toBeInTheDocument()
  })

  it('selectVault_FromBanner_LoadsThatVaultAndDisablesChangesWhenClosed', async () => {
    ownerApi.listVaults.mockResolvedValue(page([vault, old]))
    const user = renderPage()

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Chọn kho' }), '4')

    expect(await screen.findByRole('heading', { level: 1, name: 'Két cũ' })).toBeInTheDocument()
    expect(ownerApi.listAssets).toHaveBeenLastCalledWith({ vaultId: 4, page: 1, pageSize: 100 })
    for (const name of ['Sửa kho', 'Đóng kho', 'Thêm tài sản mới']) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
  })

  it('createVault_Valid_PostsAndSelectsNewVault', async () => {
    ownerApi.createVault.mockResolvedValue({ ...old, status: 'Active' })
    ownerApi.listVaults.mockResolvedValueOnce(page([vault])).mockResolvedValue(page([vault, old]))
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Tạo kho mới' }))
    const dialog = screen.getByRole('dialog', { name: 'Tạo kho mới' })
    await user.type(within(dialog).getByLabelText('Tên két'), 'Két cũ')
    await user.click(within(dialog).getByRole('button', { name: 'Tạo két' }))

    expect(ownerApi.createVault).toHaveBeenCalledWith({ name: 'Két cũ', description: null })
    expect(await screen.findByRole('heading', { level: 1, name: 'Két cũ' })).toBeInTheDocument()
  })

  it('createVault_EmptyName_ShowsErrorWithoutCallingApi', async () => {
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Tạo kho mới' }))
    await user.click(screen.getByRole('button', { name: 'Tạo két' }))

    expect(screen.getByText('Nhập tên két')).toBeInTheDocument()
    expect(ownerApi.createVault).not.toHaveBeenCalled()
  })

  it('createVault_SubscriptionExpired_ShowsMessageInDialog', async () => {
    ownerApi.createVault.mockRejectedValue(apiError(403, 'SUBSCRIPTION_EXPIRED'))
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Tạo kho mới' }))
    await user.type(screen.getByLabelText('Tên két'), 'Mới')
    await user.click(screen.getByRole('button', { name: 'Tạo két' }))

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('hết hạn')
  })

  it('editVault_Save_PutsNewValuesAndShowsNotice', async () => {
    ownerApi.updateVault.mockResolvedValue({ ...vault, name: 'Tên mới' })
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Sửa kho' }))
    const name = screen.getByLabelText('Tên két')
    await user.clear(name)
    await user.type(name, 'Tên mới')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(ownerApi.updateVault).toHaveBeenCalledWith(3, { name: 'Tên mới', description: 'Tài sản chung' })
    expect(await screen.findByText('Đã lưu két "Tên mới".')).toBeInTheDocument()
  })

  it('closeVault_Confirmed_CallsApi', async () => {
    ownerApi.closeVault.mockResolvedValue()
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Đóng kho' }))
    await user.click(screen.getByRole('button', { name: 'Xác nhận đóng' }))

    expect(ownerApi.closeVault).toHaveBeenCalledWith(3)
    expect(await screen.findByText('Đã đóng két "Két gia đình".')).toBeInTheDocument()
  })

  it('addAsset_Valid_PostsWithSelectedVault', async () => {
    ownerApi.createAsset.mockResolvedValue({ assetId: 19 })
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Thêm tài sản mới' }))
    await user.type(screen.getByLabelText('Tên tài sản'), 'Hợp đồng')
    await user.selectOptions(screen.getByLabelText(/Loại tài sản/), 'Will')
    await user.click(screen.getByRole('button', { name: 'Lưu tài sản' }))

    expect(ownerApi.createAsset).toHaveBeenCalledWith({ vaultId: 3, name: 'Hợp đồng', type: 'Will', description: null })
    expect(await screen.findByText('Đã thêm tài sản "Hợp đồng".')).toBeInTheDocument()
  })

  it('addAsset_EmptyVault_OffersFirstAsset', async () => {
    ownerApi.listAssets.mockResolvedValue(page([]))
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Thêm tài sản đầu tiên' }))

    expect(screen.getByRole('dialog', { name: 'Thêm tài sản' })).toBeInTheDocument()
  })

  it('editAsset_Save_PutsNameTypeDescription', async () => {
    ownerApi.updateAsset.mockResolvedValue(bank)
    const user = renderPage()

    await user.click(within(await screen.findByRole('article', { name: 'Sổ tiết kiệm' })).getByRole('button', { name: 'Chỉnh sửa' }))
    await user.selectOptions(screen.getByLabelText('Loại tài sản'), 'Will')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(ownerApi.updateAsset).toHaveBeenCalledWith(7, { name: 'Sổ tiết kiệm', type: 'Will', description: 'Sổ ngân hàng' })
    expect(await screen.findByText('Đã lưu tài sản.')).toBeInTheDocument()
  })
})
