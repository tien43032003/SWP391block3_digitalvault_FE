import { useCallback, useContext, useState } from 'react'
import { get, post } from '../../api/workspaceApi'
import { AuthContext } from '../../contexts/authContextValue'
import { DataState, Feedback, Field } from '../../components/workspace/WorkspaceUi'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import { clearKeys, saveKey } from '../../utils/keyStore'
import {
  clearActiveKey, generateKeyPair, getActiveKey, importPrivateKey, keyMatchesPublic, setActiveKey,
} from '../../utils/signingKey'

const readText = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(reader.error)
  reader.readAsText(file)
})

// Lưu khóa bí mật thành tệp trên máy người dùng (không gửi đi đâu)
function savePrivateKey(pem) {
  const url = URL.createObjectURL(new Blob([pem], { type: 'application/x-pem-file' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'khoa-bi-mat-legalvault.pem'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Tạo / nạp / gỡ khóa ký. onLoaded chạy khi nạp khóa thành công; onContinue (nếu có) hiện nút "Tiếp tục" sau khi đã ký số
export default function SigningKeyPanel({ onLoaded, onContinue }) {
  const auth = useContext(AuthContext)
  const userId = auth?.user?.userId
  const query = useWorkspaceData(useCallback(() => get('/signing-keys/current'), []))
  const [active, setActive] = useState(() => getActiveKey() !== null)
  const [privateKeyPem, setPrivateKeyPem] = useState('')
  const [loadError, setLoadError] = useState('')
  const action = useWorkspaceAction(() => query.reload())

  function createKey() {
    return action.run(async () => {
      const pair = await generateKeyPair()
      await post('/signing-keys', { publicKeyPem: pair.publicKeyPem })
      const key = await importPrivateKey(pair.privateKeyPem)
      setActiveKey(key)
      await saveKey(userId, key)
      setActive(true)
      setPrivateKeyPem(pair.privateKeyPem)
    }, 'Đã đăng ký khóa ký mới. Hãy tải khóa bí mật về và cất giữ cẩn thận.')
  }

  async function loadKey(event, registered) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setLoadError('')
    try {
      const key = await importPrivateKey(await readText(file))
      if (registered && !(await keyMatchesPublic(key, registered.publicKeyPem))) {
        setLoadError('Khóa bí mật này không khớp với khóa công khai đã đăng ký. Hãy chọn đúng tệp hoặc tạo khóa mới.')
        return
      }
      setActiveKey(key)
      await saveKey(userId, key)
      setActive(true)
      onLoaded?.()
    } catch (error) {
      setLoadError(error.message)
    }
  }

  function unloadKey() {
    clearActiveKey()
    clearKeys()
    setActive(false)
  }

  return (
    <>
      <p>
        Khóa ký số giúp chứng minh giấy tờ do chính bạn tải lên. Khóa bí mật <b>chỉ nằm trên máy bạn</b>, hệ thống chỉ lưu khóa công khai.
        Khóa bí mật nạp vào chỉ tồn tại trong tab này và sẽ mất khi bạn đóng tab hoặc tải lại trang.
      </p>
      <Feedback action={action} />
      <DataState query={query}>{(current) => (
        <section className="lv-work-panel">
          <h2>Trạng thái</h2>
          <p role="status">
            {current
              ? 'Đã đăng ký khóa ký số ngày ' + new Date(current.createdAt).toLocaleDateString('vi-VN') + '.'
              : 'Chưa đăng ký khóa ký số.'}
            {active && ' Bạn đã ký số. Đang dùng khóa này để ký tự động.'}
          </p>
          {loadError && <p className="lv-alert" role="alert">{loadError}</p>}
          <div className="lv-actions">
            <button type="button" className="lv-btn lv-gold" disabled={action.busy} onClick={createKey}>Tạo khóa ký mới</button>
            {privateKeyPem && (
              <button type="button" className="lv-btn lv-ghost" onClick={() => savePrivateKey(privateKeyPem)}>Tải khóa bí mật (.pem)</button>
            )}
            {active && <button type="button" className="lv-btn lv-ghost" onClick={unloadKey}>Gỡ khóa khỏi bộ nhớ</button>}
            {active && onContinue && <button type="button" className="lv-btn lv-gold" onClick={onContinue}>Tiếp tục</button>}
          </div>
          {current && <small>Tạo khóa mới sẽ thay khóa đang đăng ký; giấy tờ ký bằng khóa cũ vẫn giữ nguyên.</small>}
          <Field label="Nạp khóa bí mật (.pem)" type="file" accept=".pem" onChange={(event) => loadKey(event, current || null)} />
        </section>
      )}</DataState>
    </>
  )
}
