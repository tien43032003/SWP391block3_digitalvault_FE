import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import VaultsPage from './VaultsPage'

vi.mock('../../api/ownerApi')

const active = { vaultId: 3, name: 'Két gia đình', description: 'Tài sản chung', status: 'Active' }
const closed = { vaultId: 4, name: 'Két cũ', description: null, status: 'Closed' }
const page = (items, pageNumber = 1) => ({ page: pageNumber, pageSize: 20, items })
const apiError = (status, code) => Object.assign(new Error('x'), { status, response: { data: { code } } })

const item = (name) => screen.getByRole('heading', { name }).closest('li')

describe('VaultsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listVaults.mockResolvedValue(page([active, closed]))
  })

  it('render_WhileLoading_ShowsStatusMessage', () => {
    ownerApi.listVaults.mockImplementation(() => new Promise(() => {}))
    render(<VaultsPage />, { wrapper: MemoryRouter })

    expect(screen.getByRole('status')).toHaveTextContent(/đang tải/i)
  })

  it('render_AfterLoad_ShowsHeadingAndEveryVaultWithStatus', async () => {
    render(<VaultsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByRole('heading', { level: 1, name: /két số của bạn/i })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Két gia đình' })).toBeInTheDocument()
    expect(within(item('Két gia đình')).getByText('Tài sản chung')).toBeInTheDocument()
    expect(within(item('Két gia đình')).getByText('Đang hoạt động')).toBeInTheDocument()
    expect(within(item('Két cũ')).getByText('Đã đóng')).toBeInTheDocument()
  })

  it('render_AfterLoad_LinksVaultNameToDetailPage', async () => {
    render(<VaultsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByRole('link', { name: 'Két gia đình' })).toHaveAttribute('href', '/owner/vaults/3')
  })

  it('render_ClosedVault_HasNoEditOrCloseActions', async () => {
    render(<VaultsPage />, { wrapper: MemoryRouter })
    await screen.findByRole('heading', { name: 'Két cũ' })

    expect(within(item('Két cũ')).queryByRole('button', { name: /sửa/i })).not.toBeInTheDocument()
    expect(within(item('Két cũ')).queryByRole('button', { name: /đóng két/i })).not.toBeInTheDocument()
    expect(within(item('Két gia đình')).getByRole('button', { name: /sửa/i })).toBeInTheDocument()
  })

  it('render_NoVaults_ShowsEmptyStateWithCreateButton', async () => {
    ownerApi.listVaults.mockResolvedValue(page([]))
    render(<VaultsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByText(/chưa có két nào/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tạo két mới' })).toBeInTheDocument()
  })

  it('render_LoadFails_ShowsVietnameseErrorAndRetryReloads', async () => {
    ownerApi.listVaults.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(page([active]))
    render(<VaultsPage />, { wrapper: MemoryRouter })

    expect(await screen.findByRole('alert')).toHaveTextContent(/không kết nối được/i)
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { name: 'Két gia đình' })).toBeInTheDocument()
    expect(ownerApi.listVaults).toHaveBeenCalledTimes(2)
  })

  describe('create', () => {
    it('createButton_Click_OpensFormWithNameAndDescriptionFields', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })

      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))

      const form = screen.getByRole('form', { name: 'Tạo két mới' })
      expect(within(form).getByLabelText('Tên két')).toHaveFocus()
      expect(within(form).getByLabelText('Mô tả')).toBeInTheDocument()
    })

    it('submit_EmptyName_ShowsErrorAndSkipsRequest', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))

      await userEvent.click(screen.getByRole('button', { name: 'Tạo két' }))

      expect(screen.getByLabelText('Tên két')).toHaveAccessibleDescription('Nhập tên két')
      expect(screen.getByLabelText('Tên két')).toHaveAttribute('aria-invalid', 'true')
      expect(ownerApi.createVault).not.toHaveBeenCalled()
    })

    it('submit_ValidForm_CreatesVaultReloadsListAndShowsNotice', async () => {
      ownerApi.createVault.mockResolvedValue({ vaultId: 5, name: 'Két mới', description: null, status: 'Active' })
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))

      await userEvent.type(screen.getByLabelText('Tên két'), '  Két mới  ')
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két' }))

      expect(ownerApi.createVault).toHaveBeenCalledWith({ name: 'Két mới', description: null })
      expect(await screen.findByText(/đã tạo két "Két mới"/i)).toBeInTheDocument()
      expect(screen.queryByRole('form', { name: 'Tạo két mới' })).not.toBeInTheDocument()
      expect(ownerApi.listVaults).toHaveBeenCalledTimes(2)
    })

    it('submit_SubscriptionExpired_ShowsReadOnlyMessageAndKeepsForm', async () => {
      ownerApi.createVault.mockRejectedValue(apiError(403, 'SUBSCRIPTION_EXPIRED'))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))

      await userEvent.type(screen.getByLabelText('Tên két'), 'Két mới')
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/hết hạn.*chỉ xem/i)
      expect(screen.getByLabelText('Tên két')).toHaveValue('Két mới')
      expect(screen.getByRole('button', { name: 'Tạo két' })).toBeEnabled()
    })

    it('submit_Pending_DisablesButtonAndPreventsDoubleSubmit', async () => {
      let resolve
      ownerApi.createVault.mockImplementation(() => new Promise((r) => (resolve = r)))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))
      await userEvent.type(screen.getByLabelText('Tên két'), 'A')

      await userEvent.click(screen.getByRole('button', { name: 'Tạo két' }))
      expect(screen.getByRole('button', { name: /đang tạo/i })).toBeDisabled()
      await userEvent.type(screen.getByLabelText('Tên két'), '{Enter}')

      expect(ownerApi.createVault).toHaveBeenCalledTimes(1)
      resolve({ vaultId: 9, name: 'A', description: null, status: 'Active' })
    })

    it('cancelButton_Click_ClosesFormWithoutRequest', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(screen.getByRole('button', { name: 'Tạo két mới' }))

      await userEvent.click(screen.getByRole('button', { name: 'Huỷ' }))

      expect(screen.queryByRole('form', { name: 'Tạo két mới' })).not.toBeInTheDocument()
      expect(ownerApi.createVault).not.toHaveBeenCalled()
    })
  })

  describe('edit', () => {
    it('editButton_Click_ShowsFormPrefilledWithCurrentValues', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })

      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /sửa/i }))

      const form = screen.getByRole('form', { name: 'Sửa két' })
      expect(within(form).getByLabelText('Tên két')).toHaveValue('Két gia đình')
      expect(within(form).getByLabelText('Mô tả')).toHaveValue('Tài sản chung')
    })

    it('submit_ChangedName_UpdatesVaultAndShowsNewNameInPlace', async () => {
      ownerApi.updateVault.mockResolvedValue({ ...active, name: 'Két đã đổi tên' })
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /sửa/i }))

      const name = screen.getByLabelText('Tên két')
      await userEvent.clear(name)
      await userEvent.type(name, 'Két đã đổi tên')
      await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))

      expect(ownerApi.updateVault).toHaveBeenCalledWith(3, { name: 'Két đã đổi tên', description: 'Tài sản chung' })
      expect(await screen.findByRole('heading', { name: 'Két đã đổi tên' })).toBeInTheDocument()
      expect(screen.queryByRole('form', { name: 'Sửa két' })).not.toBeInTheDocument()
    })

    it('submit_UpdateFails404_ShowsNotFoundMessage', async () => {
      ownerApi.updateVault.mockRejectedValue(apiError(404))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /sửa/i }))

      await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/không tìm thấy/i)
    })
  })

  describe('close', () => {
    it('closeButton_Click_AsksForConfirmationBeforeCalling', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })

      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /đóng két/i }))

      expect(screen.getByText(/không thể hoàn tác|không thể thêm hay sửa/i)).toBeInTheDocument()
      expect(ownerApi.closeVault).not.toHaveBeenCalled()
    })

    it('confirmButton_Click_ClosesVaultAndReloadsList', async () => {
      ownerApi.closeVault.mockResolvedValue(undefined)
      ownerApi.listVaults
        .mockResolvedValueOnce(page([active, closed]))
        .mockResolvedValueOnce(page([{ ...active, status: 'Closed' }, closed]))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /đóng két/i }))

      await userEvent.click(screen.getByRole('button', { name: 'Xác nhận đóng' }))

      expect(ownerApi.closeVault).toHaveBeenCalledWith(3)
      expect(await within(item('Két gia đình')).findByText('Đã đóng')).toBeInTheDocument()
    })

    it('cancelButton_Click_KeepsVaultOpenWithoutRequest', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /đóng két/i }))

      await userEvent.click(screen.getByRole('button', { name: 'Không đóng' }))

      expect(ownerApi.closeVault).not.toHaveBeenCalled()
      expect(screen.queryByRole('button', { name: 'Xác nhận đóng' })).not.toBeInTheDocument()
    })

    it('confirmButton_CloseFails_ShowsErrorAndKeepsVaultActive', async () => {
      ownerApi.closeVault.mockRejectedValue(apiError(409))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })
      await userEvent.click(within(item('Két gia đình')).getByRole('button', { name: /đóng két/i }))

      await userEvent.click(screen.getByRole('button', { name: 'Xác nhận đóng' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(/tải lại/i)
      expect(within(item('Két gia đình')).getByText('Đang hoạt động')).toBeInTheDocument()
    })
  })

  describe('pagination', () => {
    const fullPage = Array.from({ length: 20 }, (_, index) => ({ vaultId: 100 + index, name: `Két ${index}`, description: null, status: 'Active' }))

    it('nextButton_FewerItemsThanPageSize_IsDisabled', async () => {
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két gia đình' })

      expect(screen.getByRole('button', { name: 'Trang sau' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled()
    })

    it('nextButton_FullPage_LoadsNextPage', async () => {
      ownerApi.listVaults.mockResolvedValueOnce(page(fullPage)).mockResolvedValueOnce(page([active], 2))
      render(<VaultsPage />, { wrapper: MemoryRouter })
      await screen.findByRole('heading', { name: 'Két 0' })

      await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }))

      expect(ownerApi.listVaults).toHaveBeenLastCalledWith({ page: 2, pageSize: 20 })
      expect(await screen.findByRole('heading', { name: 'Két gia đình' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Trang trước' })).toBeEnabled()
    })
  })
})
