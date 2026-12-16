import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import ExecutorAssignmentsPage from './ExecutorAssignmentsPage'

vi.mock('../../api/workspaceApi', () => ({ get: vi.fn(), post: vi.fn() }))

const item = { vaultId: 3, vaultName: 'Két gia đình', status: 'Active', owner: { fullName: 'Ông An' } }

describe('ExecutorAssignmentsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue({ page: 1, pageSize: 20, items: [item] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('open_AssetMissingDocuments_ShowsServerReasonAndCreatesNothing', async () => {
    const reason = 'Chưa lập được hồ sơ: "Sổ đỏ" thiếu giấy tờ.'
    workspaceApi.post.mockRejectedValue(Object.assign(new Error('x'), { status: 409, response: { data: { detail: reason } } }))
    render(<ExecutorAssignmentsPage />, { wrapper: MemoryRouter })

    await userEvent.click(await screen.findByRole('button', { name: 'Mở hồ sơ' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(reason)
    expect(workspaceApi.post).toHaveBeenCalledWith('/executor/assignments/3/handovers')
  })
})
