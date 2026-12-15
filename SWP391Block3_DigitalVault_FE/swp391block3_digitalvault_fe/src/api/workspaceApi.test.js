import { beforeEach, describe, expect, it, vi } from 'vitest'
import axiosClient from './axiosClient'
import { requestDelivery } from './workspaceApi'

vi.mock('./axiosClient', () => ({ default: { get: vi.fn() } }))

describe('requestDelivery', () => {
  beforeEach(() => vi.resetAllMocks())

  it('requestDelivery_Call_ReadsJsonInsteadOfBlob', async () => {
    const result = { message: 'ok', zipFileName: 'a.zip', sentTo: 'a***@x.com' }
    axiosClient.get.mockResolvedValue({ data: result })

    await expect(requestDelivery('/owner/assets/1/documents/2/content')).resolves.toEqual(result)

    expect(axiosClient.get).toHaveBeenCalledWith('/owner/assets/1/documents/2/content', { params: undefined })
  })
})
