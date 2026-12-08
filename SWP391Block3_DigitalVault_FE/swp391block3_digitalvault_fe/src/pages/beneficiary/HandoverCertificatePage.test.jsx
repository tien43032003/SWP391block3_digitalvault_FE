import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import * as workspaceApi from '../../api/workspaceApi'
import { BeneficiaryHandoverPage } from './BeneficiaryPages'
import HandoverCertificatePage from './HandoverCertificatePage'

vi.mock('../../api/workspaceApi')

const certificate = {
  handoverId: 42,
  assetName: 'Di chúc gia đình',
  beneficiaryName: 'Trần Thị B',
  completedAt: '2026-12-01T03:00:00Z',
  receivedAt: '2026-12-02T03:00:00Z',
  documents: [
    { fileName: 'di-chuc.pdf', sha256: 'a'.repeat(64), intact: true },
    { fileName: 'anh.png', sha256: 'b'.repeat(64), intact: false },
    { fileName: 'cu.pdf', sha256: null, intact: null },
  ],
  history: [{ action: 'Tải giấy tờ', actorName: 'Trần Thị B', at: '2026-12-02T04:00:00Z' }],
}

const renderAt = (url) => render(
  <MemoryRouter initialEntries={[url]}>
    <Routes>
      <Route path="/beneficiary/handovers/:handoverId" element={<BeneficiaryHandoverPage />} />
      <Route path="/beneficiary/handovers/:handoverId/certificate" element={<HandoverCertificatePage />} />
    </Routes>
  </MemoryRouter>,
)

describe('HandoverCertificatePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue(certificate)
  })

  it('render_Always_ShowsFingerprintAndIntegrityOfEachFile', async () => {
    renderAt('/beneficiary/handovers/42/certificate')

    expect(await screen.findByText('a'.repeat(64))).toBeInTheDocument()
    expect(screen.getByText('Nguyên vẹn')).toBeInTheDocument()
    expect(screen.getByText('Đã bị thay đổi')).toBeInTheDocument()
    expect(screen.getByText('Chưa có mã đối chiếu')).toBeInTheDocument()
    expect(workspaceApi.get).toHaveBeenCalledWith('/beneficiary/handovers/42/certificate', undefined)
  })

  it('render_Always_ShowsRecipientAndAccessHistory', async () => {
    renderAt('/beneficiary/handovers/42/certificate')

    expect(await screen.findByText('Di chúc gia đình')).toBeInTheDocument()
    expect(screen.getByText('Tải giấy tờ')).toBeInTheDocument()
    expect(screen.getAllByText(/Trần Thị B/).length).toBeGreaterThan(1)
  })

  it('print_ButtonClicked_OpensPrintDialog', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    renderAt('/beneficiary/handovers/42/certificate')

    await userEvent.click(await screen.findByRole('button', { name: 'In chứng nhận' }))

    expect(print).toHaveBeenCalled()
    print.mockRestore()
  })

  it.each([
    ['Completed', true],
    ['In_Progress', false],
  ])('handoverPage_Status%s_ShowsCertificateLinkOnlyWhenCompleted', async (status, visible) => {
    workspaceApi.getOptional.mockResolvedValue(null)
    workspaceApi.get.mockImplementation(async (url) => (
      url.endsWith('/documents') ? [] : { handoverId: 42, assetId: 7, assetName: 'Di chúc gia đình', status }
    ))
    renderAt('/beneficiary/handovers/42')

    await screen.findByText('Biên nhận')

    expect(screen.queryByRole('link', { name: 'Xem chứng nhận bàn giao' }) !== null).toBe(visible)
  })
})
