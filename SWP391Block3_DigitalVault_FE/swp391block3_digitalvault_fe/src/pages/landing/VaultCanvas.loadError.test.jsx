import { describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import VaultCanvas from './VaultCanvas'

vi.mock('./webgl', () => ({ isWebGLAvailable: () => true }))
// Mô phỏng việc nạp mã dựng cảnh bị lỗi (mất mạng, chunk hỏng...)
vi.mock('./vaultScene', () => {
  throw new Error('không nạp được')
})

describe('VaultCanvas khi nạp cảnh 3D thất bại', () => {
  it('render_SceneModuleFailsToLoad_FallsBackToStaticBackground', async () => {
    const { container } = render(<VaultCanvas progressRef={{ current: 0 }} motionOff={false} />)

    await waitFor(() => expect(container.querySelector('.lv-gl-fallback')).toBeInTheDocument())
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })
})
