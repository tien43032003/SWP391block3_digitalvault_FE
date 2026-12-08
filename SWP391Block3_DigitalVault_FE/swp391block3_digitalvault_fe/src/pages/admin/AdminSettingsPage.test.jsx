import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import AdminSettingsPage from './AdminSettingsPage'

vi.mock('../../api/workspaceApi')

const settings = [
  { key: 'proofOfLife.frequencyDays', value: '30', description: 'Số ngày giữa hai lần tưới cây', updatedAt: '2026-12-09T00:00:00Z' },
  { key: 'upload.maxFileSizeMb', value: '10', description: 'Dung lượng tối đa mỗi tệp (MB)', updatedAt: '2026-12-09T00:00:00Z' },
]

describe('AdminSettingsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue(settings)
    workspaceApi.put.mockResolvedValue(settings)
  })

  it('render_Always_ShowsEachSettingWithItsValue', async () => {
    render(<AdminSettingsPage />)

    expect(await screen.findByLabelText('Số ngày giữa hai lần tưới cây')).toHaveValue(30)
    expect(screen.getByLabelText('Dung lượng tối đa mỗi tệp (MB)')).toHaveValue(10)
    expect(workspaceApi.get).toHaveBeenCalledWith('/admin/settings', undefined)
  })

  it('save_ChangedValue_PutsOnlyChangedItems', async () => {
    render(<AdminSettingsPage />)
    const input = await screen.findByLabelText('Số ngày giữa hai lần tưới cây')

    await userEvent.clear(input)
    await userEvent.type(input, '14')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }))

    expect(workspaceApi.put).toHaveBeenCalledWith('/admin/settings', { items: [{ key: 'proofOfLife.frequencyDays', value: '14' }] })
    expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu cấu hình')
  })

  it('save_NothingChanged_DoesNotCallApi', async () => {
    render(<AdminSettingsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Lưu cấu hình' }))

    expect(workspaceApi.put).not.toHaveBeenCalled()
  })
})
