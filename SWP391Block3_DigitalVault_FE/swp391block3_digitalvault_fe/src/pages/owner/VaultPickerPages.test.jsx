import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import * as workspaceApi from '../../api/workspaceApi'
import ExecutorPage from './ExecutorPage'
import CreateHandover from './CreateHandover'

vi.mock('../../api/ownerApi')
vi.mock('../../api/workspaceApi', () => ({ get: vi.fn(), getOptional: vi.fn(), post: vi.fn(), put: vi.fn() }))

const vaults = [
  { vaultId: 3, name: 'Két gia đình', status: 'Active' },
  { vaultId: 4, name: 'Két cũ', status: 'Closed' },
]
const at = (path, element) => render(<MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>)

beforeEach(() => {
  vi.resetAllMocks()
  ownerApi.listVaults.mockResolvedValue({ items: vaults })
  workspaceApi.getOptional.mockResolvedValue(null)
})

describe('ExecutorPage', () => {
  it('render_VaultInUrl_ShowsExecutorOfThatVault', async () => {
    at('/owner/executor?vault=4', <ExecutorPage />)

    expect(await screen.findByRole('combobox', { name: 'Chọn kho' })).toHaveValue('4')
    await waitFor(() => expect(workspaceApi.getOptional).toHaveBeenCalledWith('/owner/vaults/4/executor'))
    expect(screen.getByRole('heading', { level: 1, name: 'Người thi hành' })).toBeInTheDocument()
  })

  it('render_NoVault_AsksToCreateOne', async () => {
    ownerApi.listVaults.mockResolvedValue({ items: [] })
    at('/owner/executor', <ExecutorPage />)

    expect(await screen.findByRole('link', { name: 'Tạo kho' })).toHaveAttribute('href', '/owner/assets')
  })

  it('views an eligible person before replacing the assignment of the selected vault', async () => {
    const current = { executorId: 11, fullName: 'An', status: 'Active' }
    const next = { executorId: 12, fullName: 'Bình', status: 'Active' }
    workspaceApi.getOptional.mockResolvedValueOnce(current).mockResolvedValueOnce(next)
    workspaceApi.get.mockImplementation(async (path) => path === '/owner/executors'
      ? { items: [{ userId: 11, fullName: 'An' }, { userId: 12, fullName: 'Bình' }] }
      : { userId: 12, fullName: 'Bình', status: 'Active' })
    workspaceApi.put.mockResolvedValue(undefined)
    at('/owner/executor?vault=3', <ExecutorPage />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Đổi người thi hành' }))
    expect(await screen.findByText('Đang được phân công')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Xem Bình' }))

    expect(workspaceApi.get).toHaveBeenCalledWith('/owner/executors/12', { vaultId: 3 })
    expect(workspaceApi.put).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', { name: 'Xác nhận thay người thi hành' }))

    expect(workspaceApi.put).toHaveBeenCalledWith('/owner/vaults/3/executor', { executorId: 12 })
    expect(await screen.findByText('Đã lưu phân công.')).toBeInTheDocument()
    expect(screen.getByText('Bình')).toBeInTheDocument()
  })

  it('requires confirmation to revoke and shows the former executor as history', async () => {
    const current = { executorId: 11, fullName: 'An', status: 'Active' }
    workspaceApi.getOptional.mockResolvedValueOnce(current).mockResolvedValueOnce({ ...current, status: 'Revoked' })
    workspaceApi.post.mockResolvedValue(undefined)
    at('/owner/executor?vault=3', <ExecutorPage />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thu hồi phân công' }))

    expect(screen.getByRole('group', { name: 'Xác nhận thu hồi phân công' })).toHaveTextContent(/hồ sơ.*có thể bị hủy/i)
    expect(workspaceApi.post).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Xác nhận thu hồi' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/owner/vaults/3/executor/revoke')
    expect(await screen.findByText(/Phân công gần nhất: An/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thu hồi phân công' })).not.toBeInTheDocument()
  })
})

describe('CreateHandover', () => {
  it('create_ForSelectedActiveVault_PostsHandover', async () => {
    workspaceApi.post.mockResolvedValue({ requestId: 5 })
    at('/owner/handovers', <CreateHandover />)

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Tạo hồ sơ' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/owner/vaults/3/handovers')
    expect(screen.queryByRole('option', { name: 'Két cũ' })).not.toBeInTheDocument()
  })
})
