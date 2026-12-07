import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import AssetsPage from './AssetsPage'

vi.mock('../../api/ownerApi')

const vaultA = { vaultId: 3, name: 'Két gia đình', description: null, status: 'Active' }
const vaultClosed = { vaultId: 4, name: 'Két cũ', description: null, status: 'Closed' }
const bank = { assetId: 7, name: 'Sổ tiết kiệm', type: 'Bank', description: 'Vietcombank', status: 'Active', documents: [] }
const page = (items, pageNumber = 1) => ({ page: pageNumber, pageSize: 20, items })
const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

const renderPage = () =>
  render(
    <MemoryRouter>
      <AssetsPage />
    </MemoryRouter>,
  )

describe('AssetsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listVaults.mockResolvedValue(page([vaultA, vaultClosed]))
    ownerApi.listAssets.mockResolvedValue(page([bank]))
  })

  it('render_WhileLoading_ShowsStatusMessage', () => {
    ownerApi.listAssets.mockImplementation(() => new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(/đang tải/i)
  })

  it('render_AfterLoad_ShowsHeadingAndAssetLinkedToDetail', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: /tài sản của bạn/i })).toBeInTheDocument()
    const link = await screen.findByRole('link', { name: 'Sổ tiết kiệm' })
    expect(link).toHaveAttribute('href', '/owner/assets/7')
    const item = link.closest('li')
    expect(within(item).getByText('Bank')).toBeInTheDocument()
    expect(within(item).getByText('Vietcombank')).toBeInTheDocument()
  })

  it('render_NoAssets_ShowsEmptyStateWithCreateButton', async () => {
    ownerApi.listAssets.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByText(/chưa có tài sản nào/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm tài sản' })).toBeInTheDocument()
  })

  it('render_LoadFails_ShowsVietnameseErrorAndRetryReloads', async () => {
    ownerApi.listAssets.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(page([bank]))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('link', { name: 'Sổ tiết kiệm' })).toBeInTheDocument()
  })

  it('filter_SelectVault_ReloadsAssetsOfThatVault', async () => {
    renderPage()
    await screen.findByRole('link', { name: 'Sổ tiết kiệm' })

    await userEvent.selectOptions(screen.getByLabelText('Lọc theo két'), 'Két gia đình')

    expect(ownerApi.listAssets).toHaveBeenLastCalledWith({ vaultId: 3, page: 1, pageSize: 20 })
  })

  describe('create', () => {
    const openForm = async () => {
      renderPage()
      await screen.findByRole('link', { name: 'Sổ tiết kiệm' })
      await userEvent.click(screen.getByRole('button', { name: 'Thêm tài sản' }))
      return screen.getByRole('form', { name: 'Thêm tài sản' })
    }

    it('openForm_Always_OffersOnlyActiveVaultsAndFocusesName', async () => {
      const form = await openForm()

      expect(within(form).getByLabelText('Tên tài sản')).toHaveFocus()
      const options = within(within(form).getByLabelText('Két chứa')).getAllByRole('option').map((o) => o.textContent)
      expect(options).toEqual(['Chọn két...', 'Két gia đình'])
    })

    it('submit_EmptyForm_ShowsErrorsAndSkipsRequest', async () => {
      const form = await openForm()

      await userEvent.click(within(form).getByRole('button', { name: 'Lưu tài sản' }))

      expect(within(form).getByLabelText('Két chứa')).toHaveAccessibleDescription('Chọn két chứa tài sản')
      expect(within(form).getByLabelText('Tên tài sản')).toHaveAccessibleDescription('Nhập tên tài sản')
      expect(within(form).getByLabelText('Loại tài sản')).toHaveAccessibleDescription('Nhập loại tài sản')
      expect(ownerApi.createAsset).not.toHaveBeenCalled()
    })

    it('submit_ValidForm_CreatesAssetReloadsAndShowsNotice', async () => {
      ownerApi.createAsset.mockResolvedValue({ ...bank, assetId: 8, name: 'Ví BTC' })
      const form = await openForm()

      await userEvent.selectOptions(within(form).getByLabelText('Két chứa'), 'Két gia đình')
      await userEvent.type(within(form).getByLabelText('Tên tài sản'), '  Ví BTC  ')
      await userEvent.type(within(form).getByLabelText('Loại tài sản'), 'Crypto')
      await userEvent.click(within(form).getByRole('button', { name: 'Lưu tài sản' }))

      expect(ownerApi.createAsset).toHaveBeenCalledWith({ vaultId: 3, name: 'Ví BTC', type: 'Crypto', description: null })
      expect(await screen.findByText(/đã thêm tài sản "Ví BTC"/i)).toBeInTheDocument()
      expect(screen.queryByRole('form', { name: 'Thêm tài sản' })).not.toBeInTheDocument()
      expect(ownerApi.listAssets).toHaveBeenCalledTimes(2)
    })

    it('submit_SubscriptionExpired_ShowsReadOnlyMessageAndKeepsForm', async () => {
      ownerApi.createAsset.mockRejectedValue(apiError(403, 'SUBSCRIPTION_EXPIRED'))
      const form = await openForm()

      await userEvent.selectOptions(within(form).getByLabelText('Két chứa'), 'Két gia đình')
      await userEvent.type(within(form).getByLabelText('Tên tài sản'), 'Ví BTC')
      await userEvent.type(within(form).getByLabelText('Loại tài sản'), 'Crypto')
      await userEvent.click(within(form).getByRole('button', { name: 'Lưu tài sản' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/hết hạn.*chỉ xem/i)
      expect(within(form).getByLabelText('Tên tài sản')).toHaveValue('Ví BTC')
    })
  })
})
