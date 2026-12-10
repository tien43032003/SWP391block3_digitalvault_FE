import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HubConnectionBuilder } from '@microsoft/signalr'
import { clearTokens, setAccessToken } from '../../utils/tokenStorage'
import { useHandoverChatConnection } from './useHandoverChatConnection'

vi.mock('@microsoft/signalr', () => ({ HubConnectionBuilder: vi.fn() }))

afterEach(() => {
  clearTokens()
  vi.restoreAllMocks()
})

describe('Kết nối trao đổi hồ sơ', () => {
  it('tham gia đúng hồ sơ, cập nhật khi có tin, đồng bộ khi kết nối lại và rời khi đóng trang', async () => {
    setAccessToken('initial-token')
    const connection = {
      start: vi.fn().mockResolvedValue(undefined),
      stop: vi.fn().mockResolvedValue(undefined),
      invoke: vi.fn().mockResolvedValue(undefined),
      on: vi.fn(),
      off: vi.fn(),
      onreconnecting: vi.fn(),
      onreconnected: vi.fn(),
      onclose: vi.fn(),
    }
    const builder = {
      withUrl: vi.fn().mockReturnThis(),
      withAutomaticReconnect: vi.fn().mockReturnThis(),
      build: vi.fn().mockReturnValue(connection),
    }
    HubConnectionBuilder.mockImplementation(function () { return builder })
    const reload = vi.fn()
    const { result, unmount } = renderHook(() => useHandoverChatConnection('51', reload))

    await waitFor(() => expect(result.current).toBe('connected'))
    expect(connection.invoke).toHaveBeenCalledWith('JoinHandoverChat', 51)
    expect(builder.withUrl.mock.calls[0][1].accessTokenFactory()).toBe('initial-token')
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1))

    const receive = connection.on.mock.calls.find(([name]) => name === 'ReceiveMessage')[1]
    act(() => receive({ requestId: 51, messageId: 123 }))
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(2))

    act(() => connection.onreconnecting.mock.calls[0][0]())
    expect(result.current).toBe('reconnecting')
    setAccessToken('refreshed-token')
    await act(() => connection.onreconnected.mock.calls[0][0]())
    expect(builder.withUrl.mock.calls[0][1].accessTokenFactory()).toBe('refreshed-token')
    expect(connection.invoke).toHaveBeenCalledTimes(2)
    expect(result.current).toBe('connected')
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(3))

    unmount()
    expect(connection.off).toHaveBeenCalledWith('ReceiveMessage', receive)
    expect(connection.stop).toHaveBeenCalledTimes(1)
  })
})
