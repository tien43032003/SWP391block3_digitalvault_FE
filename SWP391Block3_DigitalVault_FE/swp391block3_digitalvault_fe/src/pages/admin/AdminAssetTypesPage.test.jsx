import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import AdminAssetTypesPage from './AdminAssetTypesPage'

vi.mock('../../api/workspaceApi')

const photo = { typeId: 4, code: 'Photo', name: 'Hình ảnh', isActive: true, sortOrder: 4 }

describe('AdminAssetTypesPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue([photo])
    workspaceApi.post.mockResolvedValue({})
    workspaceApi.put.mockResolvedValue({})
  })

  it('render_Always_ListsTypesFromAdminApi', async () => {
    render(<AdminAssetTypesPage />)

    expect(await screen.findByText('Hình ảnh')).toBeInTheDocument()
    expect(workspaceApi.get).toHaveBeenCalledWith('/admin/asset-types', undefined)
  })

  it('add_Valid_PostsNewType', async () => {
    render(<AdminAssetTypesPage />)
    await screen.findByText('Hình ảnh')

    await userEvent.type(screen.getByLabelText('Mã (chữ không dấu)'), 'Letter')
    await userEvent.type(screen.getByLabelText('Tên hiển thị'), 'Thư tay')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm loại' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/admin/asset-types', { code: 'Letter', name: 'Thư tay', sortOrder: 5 })
  })

  it('toggle_ActiveType_PutsInactive', async () => {
    render(<AdminAssetTypesPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tắt Hình ảnh' }))

    expect(workspaceApi.put).toHaveBeenCalledWith('/admin/asset-types/4', { name: 'Hình ảnh', isActive: false, sortOrder: 4 })
  })

  it('rename_NewName_PutsIt', async () => {
    render(<AdminAssetTypesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Đổi tên Hình ảnh' }))

    const input = screen.getByLabelText('Tên mới của Hình ảnh')
    await userEvent.clear(input)
    await userEvent.type(input, 'Ảnh gia đình')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu tên' }))

    expect(workspaceApi.put).toHaveBeenCalledWith('/admin/asset-types/4', { name: 'Ảnh gia đình', isActive: true, sortOrder: 4 })
  })
})
