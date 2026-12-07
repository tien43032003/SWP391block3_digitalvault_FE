import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import BeneficiarySection from './BeneficiarySection'

vi.mock('../../api/ownerApi')

const binh = { assignmentId: 2, assetId: 7, beneficiaryId: 9, fullName: 'Bình', allocation: 60, status: 'Active' }
const old = { assignmentId: 1, assetId: 7, beneficiaryId: 8, fullName: 'Cũ', allocation: 40, status: 'Revoked' }
const page = (items) => ({ page: 1, pageSize: 100, items })
const apiError = (status) => Object.assign(new Error('x'), { status, response: { data: {} } })

const renderSection = async (props) => {
  render(<BeneficiarySection assetId={7} editable {...props} />)
  await screen.findByText(/đã phân bổ/i)
}

const submitNew = async (email, allocation) => {
  await userEvent.type(screen.getByLabelText('Email người thụ hưởng'), email)
  await userEvent.type(screen.getByLabelText('Tỷ lệ (%)'), allocation)
  await userEvent.click(screen.getByRole('button', { name: 'Gán' }))
}

describe('BeneficiarySection', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listAllocations.mockResolvedValue(page([binh, old]))
  })

  it('render_WithAllocations_ShowsActiveOnlyAndTotal', async () => {
    await renderSection()

    expect(screen.getByText('Bình')).toBeInTheDocument()
    expect(screen.queryByText('Cũ')).not.toBeInTheDocument()
    expect(screen.getByText('Đã phân bổ 60% · còn 40%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Tổng tỷ lệ đã phân bổ' })).toHaveAttribute('aria-valuenow', '60')
  })

  it('render_NotEditable_HidesAllActions', async () => {
    await renderSection({ editable: false })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('render_FullyAllocated_HidesAddButton', async () => {
    ownerApi.listAllocations.mockResolvedValue(page([{ ...binh, allocation: 100 }]))
    await renderSection()

    expect(screen.queryByRole('form', { name: 'Gán người thụ hưởng' })).not.toBeInTheDocument()
  })

  it('render_LoadFails_ShowsErrorAndRetries', async () => {
    ownerApi.listAllocations.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(page([binh]))
    render(<BeneficiarySection assetId={7} editable />)

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('Bình')).toBeInTheDocument()
  })

  it('render_CanStillAllocate_ShowsAssignFormWithoutStealingFocus', async () => {
    await renderSection()

    expect(screen.getByRole('form', { name: 'Gán người thụ hưởng' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email người thụ hưởng')).not.toHaveFocus()
  })

  it('assign_Success_ClearsFormForNextPerson', async () => {
    ownerApi.assignBeneficiary.mockResolvedValue({})
    await renderSection()

    await submitNew('b@example.com', '10')
    await screen.findByRole('status')

    expect(screen.getByLabelText('Email người thụ hưởng')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Gán' })).toBeEnabled()
  })

  it('assign_OverRemaining_ShowsErrorAndSkipsRequest', async () => {
    await renderSection()

    await submitNew('b@example.com', '41')

    expect(screen.getByLabelText('Tỷ lệ (%)')).toHaveAccessibleDescription('Chỉ còn phân bổ được tối đa 40%')
    expect(ownerApi.assignBeneficiary).not.toHaveBeenCalled()
  })

  it('assign_Valid_SendsNumberAndReloads', async () => {
    ownerApi.assignBeneficiary.mockResolvedValue({})
    await renderSection()

    await submitNew('b@example.com', '12,5')

    expect(ownerApi.assignBeneficiary).toHaveBeenCalledWith(7, { email: 'b@example.com', allocation: 12.5 })
    expect(await screen.findByRole('status')).toHaveTextContent('Đã gán người thụ hưởng')
    expect(ownerApi.listAllocations).toHaveBeenCalledTimes(2)
  })

  it('assign_UnknownEmail404_SaysInvitationWasSent', async () => {
    ownerApi.assignBeneficiary.mockRejectedValue(apiError(404))
    await renderSection()

    await submitNew('moi@example.com', '10')

    expect(await screen.findByRole('alert')).toHaveTextContent(/chưa có tài khoản.*email mời/i)
    expect(screen.getByLabelText('Email người thụ hưởng')).toHaveValue('moi@example.com')
  })

  it('assign_Conflict409WithVietnameseDetail_ShowsDetail', async () => {
    ownerApi.assignBeneficiary.mockRejectedValue(Object.assign(new Error('x'), { status: 409, response: { data: { detail: 'Người này đã được gán cho tài sản.' } } }))
    await renderSection()

    await submitNew('b@example.com', '10')

    expect(await screen.findByRole('alert')).toHaveTextContent('Người này đã được gán cho tài sản.')
  })

  it.each([
    [400, /chính mình/i],
    [409, /đã được gán.*bàn giao/i],
  ])('assign_Status%s_ShowsReason', async (status, message) => {
    ownerApi.assignBeneficiary.mockRejectedValue(apiError(status))
    await renderSection()

    await submitNew('b@example.com', '10')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('edit_NewValue_AllowsUpToOwnShareAndSaves', async () => {
    ownerApi.changeAllocation.mockResolvedValue({})
    await renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Sửa tỷ lệ của Bình' }))
    const input = screen.getByLabelText('Tỷ lệ mới của Bình (%)')

    await userEvent.clear(input)
    await userEvent.type(input, '100')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu tỷ lệ' }))

    expect(ownerApi.changeAllocation).toHaveBeenCalledWith(7, 2, 100)
    expect(await screen.findByRole('status')).toHaveTextContent('Đã cập nhật tỷ lệ')
  })

  it('revoke_Confirm_CallsApiAndReloads', async () => {
    ownerApi.revokeAllocation.mockResolvedValue({})
    await renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Thu hồi phân bổ của Bình' }))
    expect(ownerApi.revokeAllocation).not.toHaveBeenCalled()

    const confirm = screen.getByRole('group', { name: 'Xác nhận thu hồi phân bổ' })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Xác nhận' }))

    expect(ownerApi.revokeAllocation).toHaveBeenCalledWith(7, 2)
    expect(ownerApi.listAllocations).toHaveBeenCalledTimes(2)
  })
})
