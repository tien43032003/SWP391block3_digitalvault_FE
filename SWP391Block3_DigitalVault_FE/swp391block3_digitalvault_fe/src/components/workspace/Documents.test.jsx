import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import { Documents } from './WorkspaceUi'

vi.mock('../../api/workspaceApi')

const items = [{ documentId: 5, fileName: 'so-do.pdf' }]

describe('Documents', () => {
  beforeEach(() => vi.resetAllMocks())

  it('send_Click_RequestsEmailDeliveryAndShowsWhereItWent', async () => {
    workspaceApi.requestDelivery.mockResolvedValue({ zipFileName: 'so-do.zip', sentTo: 'a***@gmail.com' })
    render(<Documents items={items} path="/owner/handovers/1/documents" />)

    await userEvent.click(screen.getByRole('button', { name: 'Gửi về email' }))

    expect(workspaceApi.requestDelivery).toHaveBeenCalledWith('/owner/handovers/1/documents/5/content')
    expect(await screen.findByRole('status')).toHaveTextContent('a***@gmail.com')
  })

  it('send_ServerNotConfigured_ShowsError', async () => {
    workspaceApi.requestDelivery.mockRejectedValue(Object.assign(new Error('Dịch vụ gửi email chưa được cấu hình.'), { status: 503, errors: [] }))
    render(<Documents items={items} path="/owner/handovers/1/documents" />)

    await userEvent.click(screen.getByRole('button', { name: 'Gửi về email' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
