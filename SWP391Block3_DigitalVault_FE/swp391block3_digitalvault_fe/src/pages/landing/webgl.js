// Kiểm tra trình duyệt có hỗ trợ WebGL không. Không hỗ trợ thì landing page dùng nền tĩnh thay cho cảnh 3D
export function isWebGLAvailable() {
  if (typeof window === 'undefined' || !window.WebGLRenderingContext) return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}
