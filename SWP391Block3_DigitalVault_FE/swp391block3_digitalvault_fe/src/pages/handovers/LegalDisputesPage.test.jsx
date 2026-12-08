import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import LegalDisputesPage from './LegalDisputesPage'

vi.mock('../../api/workspaceApi')

const dispute = {
  disputeId: 3, requestId: 9, assetId: 7, assetName: 'Di chúc gia đình',
  raisedByName: 'Trần Thị B', relationship: 'Sibling', tier: 2,
  reason: 'Tôi có quyền', status: 'Open', resolution: null,
  createdAt: '2026-12-09T03:00:00Z', dueAt: '2026-12-16T03:00:00Z',
  coOwners: [
    { fullName: 'Lê Văn D', relationship: 'Other', tier: 4 },
    { fullName: 'Lê Văn C', relationship: 'Child', tier: 1 },
  ],
}

describe('LegalDisputesPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue([dispute])
    workspaceApi.post.mockResolvedValue({ ...dispute, status: 'Rejected' })
  })

  it('render_Always_ShowsCoOwnersOrderedByTier', async () => {
    render(<LegalDisputesPage />)

    expect(await screen.findByText('Di chúc gia đình')).toBeInTheDocument()
    expect(screen.getByText(/Trần Thị B · Anh\/Chị\/Em · Bậc 2/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').filter((item) => item.textContent.startsWith('Lê Văn')).map((item) => item.textContent))
      .toEqual(['Lê Văn C · Con · Bậc 1', 'Lê Văn D · Người ngoài gia đình · Bậc 4'])
    expect(workspaceApi.get).toHaveBeenCalledWith('/legal/disputes', undefined)
  })

  it('resolve_WithDecision_PostsStatusAndResolution', async () => {
    render(<LegalDisputesPage />)

    await userEvent.selectOptions(await screen.findByLabelText('Quyết định'), 'Rejected')
    await userEvent.type(screen.getByLabelText('Nội dung kết luận'), 'Không đủ căn cứ')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu kết luận' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/legal/disputes/3/resolve', { status: 'Rejected', resolution: 'Không đủ căn cứ' })
  })

  it('render_ClosedDispute_HidesResolveForm', async () => {
    workspaceApi.get.mockResolvedValue([{ ...dispute, status: 'Resolved', resolution: 'Xong' }])
    render(<LegalDisputesPage />)

    expect(await screen.findByText(/Xong/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Lưu kết luận' })).not.toBeInTheDocument()
  })

  it('render_NoDisputes_ShowsEmptyState', async () => {
    workspaceApi.get.mockResolvedValue([])
    render(<LegalDisputesPage />)

    expect(await screen.findByText('Chưa có khiếu nại nào.')).toBeInTheDocument()
  })
})
