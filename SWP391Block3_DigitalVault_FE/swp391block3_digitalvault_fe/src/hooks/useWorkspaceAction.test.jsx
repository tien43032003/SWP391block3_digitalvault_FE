import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useWorkspaceAction } from './useWorkspaceData'

describe('useWorkspaceAction', () => {
  it('run_MessageIsFunction_BuildsNoticeFromResult', async () => {
    const { result } = renderHook(() => useWorkspaceAction())

    await act(() => result.current.run(async () => ({ sentTo: 'a***@x.com' }), (data) => `Đã gửi tới ${data.sentTo}`))

    expect(result.current.notice).toBe('Đã gửi tới a***@x.com')
  })

  it('run_MessageIsText_KeepsWorking', async () => {
    const { result } = renderHook(() => useWorkspaceAction())

    await act(() => result.current.run(async () => 1, 'Xong'))

    expect(result.current.notice).toBe('Xong')
  })
})
