import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import AssetForm from './AssetForm'

vi.mock('../../api/ownerApi')

const optionNames = () => [...screen.getByLabelText('Loại tài sản').options].map((option) => option.textContent)

describe('AssetForm - loại tài sản', () => {
  beforeEach(() => vi.resetAllMocks())

  it('render_TypesFromApi_OffersThemAsChoices', async () => {
    ownerApi.listAssetTypes.mockResolvedValue([{ code: 'Pet', name: 'Thú cưng' }])
    render(<AssetForm initial={{ vaultId: 3 }} />)

    await waitFor(() => expect(optionNames()).toEqual(['Chọn loại tài sản', 'Thú cưng']))
  })

  it('render_ApiUnavailable_FallsBackToDefaultTypesWithoutMoney', async () => {
    ownerApi.listAssetTypes.mockRejectedValue(new Error('404'))
    render(<AssetForm initial={{ vaultId: 3 }} />)

    await waitFor(() => expect(optionNames()).toContain('Di chúc'))
    expect(optionNames().join()).not.toMatch(/ngân hàng|tiền|crypto/i)
  })

  it('submit_OldTypeNotInList_RequiresChoosingAgain', async () => {
    ownerApi.listAssetTypes.mockResolvedValue([{ code: 'Will', name: 'Di chúc' }])
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(<AssetForm initial={{ vaultId: 3, name: 'Sổ', type: 'Bank' }} onSubmit={onSubmit} />)

    await userEvent.click(screen.getByRole('button', { name: 'Lưu tài sản' }))

    expect(screen.getByLabelText('Loại tài sản')).toHaveAccessibleDescription('Chọn loại tài sản')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
