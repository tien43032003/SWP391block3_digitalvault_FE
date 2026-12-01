import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import VaultCanvas from './VaultCanvas'
import { isWebGLAvailable } from './webgl'
import { createVaultScene } from './vaultScene'

vi.mock('./webgl', () => ({ isWebGLAvailable: vi.fn() }))
vi.mock('./vaultScene', () => ({ createVaultScene: vi.fn() }))

describe('VaultCanvas', () => {
  let scene

  beforeEach(() => {
    scene = { dispose: vi.fn(), setMotionOff: vi.fn() }
    createVaultScene.mockReset().mockReturnValue(scene)
    isWebGLAvailable.mockReset()
  })

  it('render_WebGLUnavailable_ShowsStaticFallbackAndNeverBuildsScene', () => {
    isWebGLAvailable.mockReturnValue(false)

    const { container } = render(<VaultCanvas progressRef={{ current: 0 }} motionOff={false} />)

    expect(container.querySelector('.lv-gl-fallback')).toBeInTheDocument()
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
    expect(createVaultScene).not.toHaveBeenCalled()
  })

  it('render_WebGLAvailable_BuildsSceneOnTheCanvas', async () => {
    isWebGLAvailable.mockReturnValue(true)
    const progressRef = { current: 0 }

    const { container } = render(<VaultCanvas progressRef={progressRef} motionOff />)

    await waitFor(() => expect(createVaultScene).toHaveBeenCalledTimes(1))
    expect(createVaultScene).toHaveBeenCalledWith(container.querySelector('canvas'), {
      progressRef,
      motionOff: true,
    })
  })

  it('unmount_SceneBuilt_DisposesScene', async () => {
    isWebGLAvailable.mockReturnValue(true)
    const { unmount } = render(<VaultCanvas progressRef={{ current: 0 }} motionOff={false} />)
    await waitFor(() => expect(createVaultScene).toHaveBeenCalled())

    unmount()

    expect(scene.dispose).toHaveBeenCalledTimes(1)
  })

  it('rerender_MotionPreferenceChanges_UpdatesExistingSceneWithoutRebuilding', async () => {
    isWebGLAvailable.mockReturnValue(true)
    const progressRef = { current: 0 }
    const { rerender } = render(<VaultCanvas progressRef={progressRef} motionOff={false} />)
    await waitFor(() => expect(createVaultScene).toHaveBeenCalled())

    rerender(<VaultCanvas progressRef={progressRef} motionOff />)

    expect(scene.setMotionOff).toHaveBeenLastCalledWith(true)
    expect(createVaultScene).toHaveBeenCalledTimes(1)
  })
})
