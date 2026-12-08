import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as workspaceApi from '../../api/workspaceApi'
import BeneficiaryDisputePage from './BeneficiaryDisputePage'
import { BeneficiaryHandoverPage } from './BeneficiaryPages'

vi.mock('../../api/workspaceApi')

const PATH = '/beneficiary/handovers/42/disputes'
const dispute = {
  disputeId: 3, reason: 'Tôi là con ruột', status: 'Open', resolution: null,
  createdAt: '2026-12-09T03:00:00Z', dueAt: '2026-12-16T03:00:00Z',
}

const renderAt = (url) => render(
  <MemoryRouter initialEntries={[url]}>
    <Routes>
      <Route path="/beneficiary/handovers/:handoverId" element={<BeneficiaryHandoverPage />} />
      <Route path="/beneficiary/handovers/:handoverId/disputes" element={<BeneficiaryDisputePage />} />
    </Routes>
  </MemoryRouter>,
)

describe('BeneficiaryDisputePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue([])
    workspaceApi.post.mockResolvedValue(dispute)
  })

  it('submit_WithReason_PostsDispute', async () => {
    renderAt(PATH)

    await userEvent.type(await screen.findByLabelText('Lý do khiếu nại'), '  Tôi là con ruột  ')
    await userEvent.click(screen.getByRole('button', { name: 'Gửi khiếu nại' }))

    expect(workspaceApi.post).toHaveBeenCalledWith(PATH, { reason: 'Tôi là con ruột' })
    expect(await screen.findByRole('status')).toHaveTextContent('Đã gửi khiếu nại')
  })

  it('render_OpenDispute_ShowsLockNoticeAndHidesForm', async () => {
    workspaceApi.get.mockResolvedValue([dispute])
    renderAt(PATH)

    expect(await screen.findByText('Đang chờ xử lý')).toBeInTheDocument()
    expect(screen.getByText(/Tài sản đang bị khóa/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Lý do khiếu nại')).not.toBeInTheDocument()
  })

  it('render_ResolvedDispute_ShowsResolutionAndAllowsNewDispute', async () => {
    workspaceApi.get.mockResolvedValue([{ ...dispute, status: 'Resolved', resolution: 'Giữ nguyên chỉ định' }])
    renderAt(PATH)

    expect(await screen.findByText('Đã giải quyết')).toBeInTheDocument()
    expect(screen.getByText(/Giữ nguyên chỉ định/)).toBeInTheDocument()
    expect(screen.getByLabelText('Lý do khiếu nại')).toBeInTheDocument()
  })

  it('handoverPage_Always_LinksToDisputes', async () => {
    workspaceApi.getOptional.mockResolvedValue(null)
    workspaceApi.get.mockImplementation(async (url) => (
      url.endsWith('/documents') ? [] : { handoverId: 42, assetId: 7, assetName: 'Di chúc', status: 'In_Progress' }
    ))
    renderAt('/beneficiary/handovers/42')

    expect(await screen.findByRole('link', { name: 'Khiếu nại' })).toHaveAttribute('href', PATH)
  })
})
