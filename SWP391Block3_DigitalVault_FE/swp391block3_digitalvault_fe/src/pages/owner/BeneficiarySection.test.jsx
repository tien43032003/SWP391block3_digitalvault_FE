import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import BeneficiarySection from './BeneficiarySection'

vi.mock('../../api/ownerApi')

const binh = { assignmentId: 2, assetId: 7, beneficiaryId: 9, fullName: 'Bình', relationship: 'Child', status: 'Active' }
const old = { assignmentId: 1, assetId: 7, beneficiaryId: 8, fullName: 'Cũ', relationship: 'Spouse', status: 'Revoked' }
const page = (items) => ({ page: 1, pageSize: 100, items })
const apiError = (status) => Object.assign(new Error('x'), { status, response: { data: {} } })

const renderSection = async (props) => {
  render(<BeneficiarySection assetId={7} editable {...props} />)
  await screen.findByRole('form', { name: 'Thêm người đồng sở hữu' }).catch(() => screen.findByText('Bình'))
}

const submitNew = async (email, relationship = 'Child') => {
  await userEvent.type(screen.getByLabelText('Email người đồng sở hữu'), email)
  if (relationship) await userEvent.selectOptions(screen.getByLabelText('Quan hệ với bạn'), relationship)
  await userEvent.click(screen.getByRole('button', { name: 'Thêm' }))
}

describe('BeneficiarySection', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listAllocations.mockResolvedValue(page([binh, old]))
  })

  it('render_WithCoOwners_ShowsActiveOnlyWithRelationship', async () => {
    await renderSection()

    expect(screen.getByRole('heading', { name: 'Người đồng sở hữu' })).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Người đồng sở hữu' })).getByText('Con')).toBeInTheDocument()
    expect(screen.queryByText('Cũ')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/%|tỷ lệ/i)
  })

  it('render_NotEditable_HidesAllActions', async () => {
    await renderSection({ editable: false })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('render_LoadFails_ShowsErrorAndRetries', async () => {
    ownerApi.listAllocations.mockRejectedValueOnce(apiError(null)).mockResolvedValueOnce(page([binh]))
    render(<BeneficiarySection assetId={7} editable />)

    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('Bình')).toBeInTheDocument()
  })

  it('render_Editable_ShowsAssignFormWithoutStealingFocus', async () => {
    await renderSection()

    expect(screen.getByRole('form', { name: 'Thêm người đồng sở hữu' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email người đồng sở hữu')).not.toHaveFocus()
  })

  it('assign_Success_ClearsFormForNextPerson', async () => {
    ownerApi.assignBeneficiary.mockResolvedValue({})
    await renderSection()

    await submitNew('b@example.com')
    await screen.findByRole('status')

    expect(screen.getByLabelText('Email người đồng sở hữu')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Thêm' })).toBeEnabled()
  })

  it('assign_NoRelationship_ShowsErrorAndSkipsRequest', async () => {
    await renderSection()

    await submitNew('b@example.com', '')

    expect(screen.getByLabelText('Quan hệ với bạn')).toHaveAccessibleDescription('Chọn quan hệ với bạn')
    expect(ownerApi.assignBeneficiary).not.toHaveBeenCalled()
  })

  it('assign_Valid_SendsRelationshipAndReloads', async () => {
    ownerApi.assignBeneficiary.mockResolvedValue({})
    await renderSection()

    await submitNew('b@example.com', 'Sibling')

    expect(ownerApi.assignBeneficiary).toHaveBeenCalledWith(7, { email: 'b@example.com', relationship: 'Sibling' })
    expect(await screen.findByRole('status')).toHaveTextContent('Đã thêm người đồng sở hữu')
    expect(ownerApi.listAllocations).toHaveBeenCalledTimes(2)
  })

  it('assign_UnknownEmail404_SaysInvitationWasSent', async () => {
    ownerApi.assignBeneficiary.mockRejectedValue(apiError(404))
    await renderSection()

    await submitNew('moi@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent(/chưa có tài khoản.*email mời/i)
    expect(screen.getByLabelText('Email người đồng sở hữu')).toHaveValue('moi@example.com')
  })

  it('assign_Conflict409WithVietnameseDetail_ShowsDetail', async () => {
    ownerApi.assignBeneficiary.mockRejectedValue(Object.assign(new Error('x'), { status: 409, response: { data: { detail: 'Người này đã được gán cho tài sản.' } } }))
    await renderSection()

    await submitNew('b@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent('Người này đã được gán cho tài sản.')
  })

  it.each([
    [400, /chính mình/i],
    [409, /đã được gán.*bàn giao/i],
  ])('assign_Status%s_ShowsReason', async (status, message) => {
    ownerApi.assignBeneficiary.mockRejectedValue(apiError(status))
    await renderSection()

    await submitNew('b@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('edit_NewRelationship_Saves', async () => {
    ownerApi.changeRelationship.mockResolvedValue({})
    await renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Sửa quan hệ của Bình' }))

    await userEvent.selectOptions(screen.getByLabelText('Quan hệ mới của Bình'), 'Spouse')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(ownerApi.changeRelationship).toHaveBeenCalledWith(7, 2, 'Spouse')
    expect(await screen.findByRole('status')).toHaveTextContent('Đã cập nhật quan hệ')
  })

  it('revoke_Confirm_CallsApiAndReloads', async () => {
    ownerApi.revokeAllocation.mockResolvedValue({})
    await renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Xoá người đồng sở hữu Bình' }))
    expect(ownerApi.revokeAllocation).not.toHaveBeenCalled()

    const confirm = screen.getByRole('group', { name: 'Xác nhận xoá người đồng sở hữu' })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Xác nhận' }))

    expect(ownerApi.revokeAllocation).toHaveBeenCalledWith(7, 2)
    expect(ownerApi.listAllocations).toHaveBeenCalledTimes(2)
  })
})
