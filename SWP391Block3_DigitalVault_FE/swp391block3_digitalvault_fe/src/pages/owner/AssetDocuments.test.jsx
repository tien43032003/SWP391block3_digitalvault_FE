import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import AssetDocuments from './AssetDocuments'

vi.mock('../../api/workspaceApi')

describe('AssetDocuments', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue({ items: [{ documentId: 7, fileName: 'hop-dong.pdf', status: 'Active', isEncrypted: true }] })
  })

  it('send_Click_RequestsEmailDeliveryOfThatDocument', async () => {
    workspaceApi.requestDelivery.mockResolvedValue({ zipFileName: 'hop-dong.zip', sentTo: 'b***@gmail.com' })
    render(<AssetDocuments path="/owner/assets/3" editable={false} />)

    await userEvent.click(await screen.findByRole('button', { name: 'Gửi về email' }))

    expect(workspaceApi.requestDelivery).toHaveBeenCalledWith('/owner/assets/3/documents/7/content')
    expect(await screen.findByRole('status')).toHaveTextContent('hop-dong.zip')
  })
})
