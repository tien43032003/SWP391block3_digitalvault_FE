import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const MAX_TEXT_CHARS = 50000

function previewKind(file) {
  const name = file.name.toLowerCase()
  if (file.type.startsWith('image/') || /\.(png|jpe?g)$/.test(name)) return 'image'
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (file.type.startsWith('text/') || name.endsWith('.txt')) return 'text'
  return 'none'
}

// Địa chỉ tạm để xem ảnh/PDF; thu hồi khi đóng. Mọi thứ chạy trên máy người dùng, không gửi lên server
function useObjectUrl(file, enabled) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!enabled) return undefined
    const created = URL.createObjectURL(file)
    // Tạo và thu hồi địa chỉ tạm phải nằm trong effect (an toàn với StrictMode), nên cần setState ở đây
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [file, enabled])
  return url
}

function useFileText(file, enabled) {
  const [text, setText] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    let active = true
    const reader = new FileReader()
    reader.onload = () => { if (active) setText(String(reader.result).slice(0, MAX_TEXT_CHARS)) }
    reader.onerror = () => { if (active) setText('Không đọc được nội dung tệp.') }
    reader.readAsText(file)
    return () => { active = false }
  }, [file, enabled])
  return text
}

// Hộp thoại xem trước nội dung tệp (ảnh, PDF, văn bản) trước khi gửi
export function FilePreviewModal({ file, onClose }) {
  const titleId = useId()
  const kind = previewKind(file)
  const url = useObjectUrl(file, kind === 'image' || kind === 'pdf')
  const text = useFileText(file, kind === 'text')

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="lv-preview-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="lv-preview" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="lv-preview-head">
          <h2 id={titleId}>{file.name}</h2>
          <button type="button" className="lv-btn lv-ghost" onClick={onClose}>Đóng</button>
        </div>
        <div className="lv-preview-body">
          {kind === 'image' && url && <img src={url} alt={file.name} />}
          {kind === 'pdf' && url && <iframe src={url} title={'Xem trước ' + file.name} />}
          {kind === 'text' && <pre>{text ?? 'Đang đọc tệp...'}</pre>}
          {kind === 'none' && <p>Không xem trước được loại tệp này. Chỉ hỗ trợ PNG, JPG, PDF và TXT.</p>}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Ô chọn tệp kèm nút "Xem trước" cho từng tệp đã chọn. Ô nhập vẫn là input thường nên FormData hoạt động như cũ
export function FileField({ label, onFilesChange, ...inputProps }) {
  const id = useId()
  const input = useRef(null)
  const [files, setFiles] = useState([])
  const [open, setOpen] = useState(null)

  useEffect(() => {
    const form = input.current?.form
    if (!form) return undefined
    // Form được reset (sau khi gửi xong) thì xóa danh sách tệp đã chọn
    const onReset = () => setFiles([])
    form.addEventListener('reset', onReset)
    return () => form.removeEventListener('reset', onReset)
  }, [])

  return (
    <div className="lv-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={input}
        type="file"
        {...inputProps}
        onChange={(event) => {
          const list = Array.from(event.target.files ?? [])
          setFiles(list)
          onFilesChange?.(list, event)
        }}
      />
      {files.length > 0 && (
        <div className="lv-actions">
          {files.map((file) => (
            <button key={file.name + file.size} type="button" className="lv-btn lv-ghost"
              aria-label={'Xem trước ' + file.name} onClick={() => setOpen(file)}>Xem trước</button>
          ))}
        </div>
      )}
      {open && <FilePreviewModal file={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
