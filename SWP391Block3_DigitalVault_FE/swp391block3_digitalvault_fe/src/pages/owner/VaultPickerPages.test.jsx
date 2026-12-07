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
