import { useEffect, useRef, useState } from 'react'
import { isWebGLAvailable } from './webgl'

// Canvas WebGL của két sắt. Thư viện three và mã dựng cảnh chỉ được nạp khi trình duyệt hỗ trợ WebGL.
// Không hỗ trợ hoặc nạp lỗi thì hiện nền tĩnh, trang vẫn dùng bình thường
function VaultCanvas({ progressRef, motionOff }) {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const [supported] = useState(() => isWebGLAvailable())
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!supported) return undefined

    let disposed = false
    import('./vaultScene')
      .then(({ createVaultScene }) => {
        if (disposed) return
        sceneRef.current = createVaultScene(canvasRef.current, { progressRef, motionOff })
      })
      .catch(() => setFailed(true))

    return () => {
      disposed = true
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
    // Chỉ dựng cảnh một lần; thay đổi chuyển động được áp dụng qua setMotionOff ở effect bên dưới
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported, progressRef])

  useEffect(() => {
    sceneRef.current?.setMotionOff(motionOff)
  }, [motionOff])

  if (!supported || failed) {
    return <div className="lv-gl-fallback" aria-hidden="true" />
  }
  return <canvas ref={canvasRef} className="lv-gl" aria-hidden="true" />
}

export default VaultCanvas
