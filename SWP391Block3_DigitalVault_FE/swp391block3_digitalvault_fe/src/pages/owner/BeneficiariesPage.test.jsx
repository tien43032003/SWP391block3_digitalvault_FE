import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import BeneficiariesPage from './BeneficiariesPage'

vi.mock('../../api/ownerApi')

const rows = [
  { assetId: 7, beneficiaryId: 9, fullName: 'Bình', relationship: 'Child', status: 'Active' },
  { assetId: 99, beneficiaryId: 10, fullName: 'Chi', relationship: 'Sibling', status: 'Active' },
  { assetId: 7, beneficiaryId: 8, fullName: 'Cũ', relationship: 'Spouse', status: 'Revoked' },
]
const page = (items) => ({ page: 1, pageSize: 20, items })
const renderPage = () => render(<BeneficiariesPage />, { wrapper: MemoryRouter })

describe('BeneficiariesPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listBeneficiaries.mockResolvedValue(page(rows))
    ownerApi.listAssets.mockResolvedValue(page([{ assetId: 7, name: 'Sổ tiết kiệm' }]))
  })

  afterEach(() => vi.unstubAllEnvs())

  it('render_AfterLoad_ShowsActiveRowsWithAssetLinks', async () => {
    renderPage()

    expect(await screen.findByText('Bình')).toBeInTheDocument()
    expect(screen.queryByText('Cũ')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sổ tiết kiệm' })).toHaveAttribute('href', '/owner/assets/7')
    expect(screen.getByRole('link', { name: 'Tài sản #99' })).toHaveAttribute('href', '/owner/assets/99')
    expect(screen.getByText('Con')).toBeInTheDocument()
  })

  it('render_NoRows_ShowsEmptyMessage', async () => {
    ownerApi.listBeneficiaries.mockResolvedValue(page([]))
    renderPage()

    expect(await screen.findByText(/chưa có người thụ hưởng/i)).toBeInTheDocument()
  })

  it('render_LoadFails_ShowsErrorAndRetries', async () => {
    ownerApi.listBeneficiaries.mockRejectedValueOnce(Object.assign(new Error('x'), { status: null }))
    renderPage()

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('Bình')).toBeInTheDocument()
  })

  it('opens management from a directory row without leaving the beneficiaries page', async () => {
    ownerApi.getAsset.mockResolvedValue({ assetId: 7, name: 'Sổ tiết kiệm', status: 'Active' })
    ownerApi.listAllocations.mockResolvedValue(page([{ ...rows[0], assignmentId: 2 }]))
    ownerApi.changeRelationship.mockResolvedValue({})
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Quản lý người thụ hưởng của Sổ tiết kiệm' }))
    await user.click(await screen.findByRole('button', { name: 'Sửa quan hệ của Bình' }))
    await user.selectOptions(screen.getByLabelText('Quan hệ mới của Bình'), 'Spouse')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(ownerApi.changeRelationship).toHaveBeenCalledWith(7, 2, 'Spouse')
    expect(screen.getByRole('heading', { level: 1, name: 'Người thụ hưởng của bạn' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tất cả người thụ hưởng' }))
    expect(await screen.findByRole('list', { name: 'Danh sách người thụ hưởng' })).toBeInTheDocument()
  })

  it('adds a first beneficiary by allocation when pointed at the supplied Swagger host', async () => {
    vi.stubEnv('VITE_BENEFICIARY_MODE', '')
    vi.stubEnv('VITE_PROXY_TARGET', 'https://vault-owner-be.huydevops.id.vn')
    ownerApi.listBeneficiaries.mockResolvedValue(page([]))
    ownerApi.getAsset.mockResolvedValue({ assetId: 7, name: 'Sổ tiết kiệm', status: 'Active' })
    ownerApi.listAllocations.mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([
      { assetId: 7, assignmentId: 2, beneficiaryId: 9, fullName: 'Bình', allocation: 60.25, status: 'Active' },
    ]))
    ownerApi.assignBeneficiary.mockResolvedValue({})
    renderPage()
    const user = userEvent.setup()
    await user.selectOptions(await screen.findByLabelText('Chọn tài sản để quản lý'), '7')
    await user.type(await screen.findByLabelText('Email người thụ hưởng'), 'binh@example.com')
    await user.type(screen.getByLabelText('Tỷ lệ phân bổ (%)'), '60.25')
    expect(screen.queryByLabelText('Quan hệ với bạn')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Thêm', exact: true }))

    expect(ownerApi.assignBeneficiary).toHaveBeenCalledWith(7, { email: 'binh@example.com', allocation: 60.25 })
    expect(await screen.findByText('60,25%')).toBeInTheDocument()
    expect(await screen.findByText(/Còn 39\.75%/)).toBeInTheDocument()
  })
})
