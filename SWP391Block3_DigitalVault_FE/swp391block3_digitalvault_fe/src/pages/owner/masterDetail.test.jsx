import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import AssetDetailPage from './AssetDetailPage'
import AssetsPage from './AssetsPage'
import VaultDetailPage from './VaultDetailPage'
import VaultsPage from './VaultsPage'

vi.mock('../../api/ownerApi')

const page = (items) => ({ page: 1, pageSize: 20, items })
const vaults = [
  { vaultId: 3, name: 'Két gia đình', description: null, status: 'Active' },
  { vaultId: 4, name: 'Két công việc', description: null, status: 'Active' },
]
const asset = (assetId, name) => ({ assetId, name, type: 'Bank', description: null, status: 'Active', documents: [] })
const assets = [asset(7, 'Sổ tiết kiệm'), asset(8, 'Ví BTC')]

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/owner/assets" element={<AssetsPage />}>
          <Route path=":assetId" element={<AssetDetailPage />} />
        </Route>
        <Route path="/owner/vaults" element={<VaultsPage />}>
          <Route path=":vaultId" element={<VaultDetailPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

// Khung chi tiết là một region mang tên mục đang chọn (tiêu đề trong danh sách cũng là h2)
const detail = (name) => screen.findByRole('region', { name })

// Phần giấy tờ và người thi hành gọi API riêng
vi.mock('../../api/workspaceApi', async (importOriginal) => ({
  ...(await importOriginal()),
  get: async () => ({ items: [] }),
  getOptional: async () => null,
  post: vi.fn(),
}))

describe('Owner list and detail side by side', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listVaults.mockResolvedValue(page(vaults))
    ownerApi.getVault.mockImplementation(async (id) => vaults.find((v) => v.vaultId === id))
    ownerApi.listAssets.mockResolvedValue(page(assets))
    ownerApi.getAsset.mockImplementation(async (id) => assets.find((a) => a.assetId === Number(id)))
    ownerApi.listAllocations.mockResolvedValue(page([]))
  })

  it('assets_NoneSelected_OpensFirstAssetBesideList', async () => {
    renderAt('/owner/assets')

    expect(await detail('Sổ tiết kiệm')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /tài sản của bạn/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sổ tiết kiệm' })).toHaveAttribute('aria-current', 'page')
  })

  it('assets_ClickAnother_SwitchesDetailAndKeepsList', async () => {
    renderAt('/owner/assets')
    await detail('Sổ tiết kiệm')

    await userEvent.click(screen.getByRole('link', { name: 'Ví BTC' }))

    expect(await detail('Ví BTC')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sổ tiết kiệm' })).toBeInTheDocument()
  })

  it('assets_RenameInDetail_RefreshesList', async () => {
    ownerApi.updateAsset.mockResolvedValue(asset(7, 'Sổ mới'))
    renderAt('/owner/assets/7')
    await detail('Sổ tiết kiệm')

    await userEvent.click(screen.getByRole('button', { name: 'Sửa' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    await detail('Sổ mới')

    expect(ownerApi.listAssets).toHaveBeenCalledTimes(2)
  })

  it('vaults_NoneSelected_OpensFirstVault', async () => {
    renderAt('/owner/vaults')

    expect(await detail('Két gia đình')).toBeInTheDocument()
  })

  it('vaults_ClickAnother_ShowsThatVault', async () => {
    renderAt('/owner/vaults')
    await detail('Két gia đình')

    await userEvent.click(screen.getByRole('link', { name: 'Két công việc' }))

    expect(await detail('Két công việc')).toBeInTheDocument()
  })
})
