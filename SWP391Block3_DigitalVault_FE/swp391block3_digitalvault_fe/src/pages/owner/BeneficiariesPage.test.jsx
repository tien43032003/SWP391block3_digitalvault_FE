import { beforeEach, describe, expect, it, vi } from 'vitest'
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
})
