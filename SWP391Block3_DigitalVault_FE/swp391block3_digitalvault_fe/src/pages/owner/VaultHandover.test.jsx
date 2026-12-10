import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import * as workspaceApi from '../../api/workspaceApi'
import VaultHandover from './VaultHandover'

vi.mock('../../api/ownerApi')
vi.mock('../../api/workspaceApi', () => ({ get: vi.fn(), post: vi.fn() }))

const asset = (assetId, name, status = 'Active') => ({ assetId, name, status })
const docs = (...items) => ({ items })
const people = (...items) => ({ items })

// Mỗi tài sản: danh sách giấy tờ và người đồng sở hữu theo id
function setup({ assets, documents = {}, owners = {} }) {
  ownerApi.listAssets.mockResolvedValue({ items: assets })
  workspaceApi.get.mockImplementation(async (path) => {
    const id = Number(/assets\/(\d+)\/documents/.exec(path)?.[1])
    return documents[id] ?? docs()
  })
  ownerApi.listAllocations.mockImplementation(async (id) => owners[id] ?? people())
  render(<VaultHandover vaultId={3} />, { wrapper: MemoryRouter })
}
const createButton = () => screen.findByRole('button', { name: 'Tạo hồ sơ' })

describe('VaultHandover', () => {
  beforeEach(() => vi.resetAllMocks())

  it('render_AllAssetsReady_EnablesCreateWithoutWarning', async () => {
    setup({
      assets: [asset(1, 'Sổ đỏ')],
      documents: { 1: docs({ documentId: 9, status: 'Active' }) },
      owners: { 1: people({ assignmentId: 4, status: 'Active' }) },
    })

    expect(await createButton()).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('render_AssetWithoutDocuments_ListsItAndDisablesCreate', async () => {
    setup({
      assets: [asset(1, 'Sổ đỏ')],
      owners: { 1: people({ assignmentId: 4, status: 'Active' }) },
    })

    expect(await screen.findByText(/"Sổ đỏ" thiếu giấy tờ/)).toBeInTheDocument()
    expect(await createButton()).toBeDisabled()
  })

  it('render_AssetWithoutBeneficiary_ListsItAndDisablesCreate', async () => {
    setup({
      assets: [asset(1, 'Sổ đỏ')],
      documents: { 1: docs({ documentId: 9, status: 'Active' }) },
    })

    expect(await screen.findByText(/"Sổ đỏ" chưa có người thụ hưởng/)).toBeInTheDocument()
    expect(await createButton()).toBeDisabled()
  })

  it('render_OneReadyAndOneNot_NamesOnlyTheIncompleteOne', async () => {
    setup({
      assets: [asset(1, 'Sổ đỏ'), asset(2, 'Ví điện tử')],
      documents: { 1: docs({ documentId: 9, status: 'Active' }) },
      owners: { 1: people({ assignmentId: 4, status: 'Active' }), 2: people({ assignmentId: 5, status: 'Active' }) },
    })

    expect(await screen.findByText(/"Ví điện tử" thiếu giấy tờ/)).toBeInTheDocument()
    expect(screen.queryByText(/"Sổ đỏ"/)).not.toBeInTheDocument()
    expect(await createButton()).toBeDisabled()
  })

  it('render_RevokedAssetsAndDocuments_AreIgnored', async () => {
    setup({
      assets: [asset(1, 'Sổ đỏ'), asset(2, 'Đã thu hồi', 'Revoked')],
      documents: { 1: docs({ documentId: 9, status: 'Active' }, { documentId: 10, status: 'Revoked' }) },
      owners: { 1: people({ assignmentId: 4, status: 'Active' }, { assignmentId: 6, status: 'Revoked' }) },
    })

    expect(await createButton()).toBeEnabled()
    expect(screen.queryByText(/Đã thu hồi/)).not.toBeInTheDocument()
  })

  it('render_VaultWithoutActiveAssets_ExplainsAndDisablesCreate', async () => {
    setup({ assets: [] })

    expect(await screen.findByText(/chưa có tài sản nào đang hoạt động/)).toBeInTheDocument()
    expect(await createButton()).toBeDisabled()
  })

  it('render_CheckFails_StillAllowsCreateBecauseServerValidates', async () => {
    ownerApi.listAssets.mockRejectedValue(new Error('x'))
    render(<VaultHandover vaultId={3} />, { wrapper: MemoryRouter })

    expect(await screen.findByText(/Không kiểm tra trước được/)).toBeInTheDocument()
    expect(await createButton()).toBeEnabled()
  })

  it('create_WhenReady_PostsHandoverForTheWholeVault', async () => {
    workspaceApi.post.mockResolvedValue({ requestId: 5 })
    setup({
      assets: [asset(1, 'Sổ đỏ')],
      documents: { 1: docs({ documentId: 9, status: 'Active' }) },
      owners: { 1: people({ assignmentId: 4, status: 'Active' }) },
    })

    await userEvent.click(await createButton())

    expect(workspaceApi.post).toHaveBeenCalledWith('/owner/vaults/3/handovers')
  })
})
