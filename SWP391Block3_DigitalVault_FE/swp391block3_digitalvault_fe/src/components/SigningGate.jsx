import { useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { get } from '../api/workspaceApi'
import { AuthContext } from '../contexts/authContextValue'
import SigningKeyPanel from '../pages/account/SigningKeyPanel'
import { clearKeys, loadKey } from '../utils/keyStore'
import { clearActiveKey, getActiveKey, keyMatchesPublic, setActiveKey } from '../utils/signingKey'

// Cổng ký số: chưa nạp khóa ký thì chưa vào được kho, tài sản và các form tải tệp.
// Trang "Khóa ký số" luôn mở để người dùng tạo/nạp khóa.
export default function SigningGate({ children }) {
  const auth = useContext(AuthContext)
  const userId = auth?.user?.userId
  const { pathname } = useLocation()
  const [state, setState] = useState(() => (getActiveKey() ? 'open' : 'checking'))
  const [justSigned, setJustSigned] = useState(false)

  // Khóa đã nhớ từ lần trước (F5) mà khớp khóa đã đăng ký thì dùng lại luôn
  useEffect(() => {
    if (state !== 'checking') return undefined
    let active = true
    Promise.all([loadKey(userId), get('/signing-keys/current').catch(() => null)])
      .then(async ([saved, registered]) => {
        const usable = saved && registered?.publicKeyPem && await keyMatchesPublic(saved, registered.publicKeyPem)
        if (!active) return
        if (usable) setActiveKey(saved)
        setState(usable ? 'open' : 'locked')
      })
      .catch(() => { if (active) setState('locked') })
    return () => { active = false }
  }, [state, userId])

  function unload() {
    clearActiveKey()
    clearKeys()
    setJustSigned(false)
    setState('locked')
  }

  if (pathname.endsWith('/signing-key')) return children
  if (state === 'checking') return <p className="lv-loading" role="status">Đang kiểm tra khóa ký số...</p>

  if (state === 'locked') {
    return (
      <section className="lv-work-panel">
        <h1>Cần ký số để tiếp tục</h1>
        <p>Bạn cần tạo hoặc nạp khóa ký số trước khi mở kho, thêm hoặc xem tài sản và tải giấy tờ.</p>
        <SigningKeyPanel
          onLoaded={() => { setJustSigned(true); setState('open') }}
          onContinue={() => { setJustSigned(true); setState('open') }}
        />
      </section>
    )
  }

  return (
    <>
      <div className="lv-actions lv-signed-bar">
        <span className="lv-badge lv-on">Đã ký số</span>
        <button type="button" className="lv-linkbtn" onClick={unload}>Gỡ khóa</button>
      </div>
      {justSigned && <p className="lv-notice" role="status">Bạn đã ký số</p>}
      {children}
    </>
  )
}
