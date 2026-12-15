import { useId } from 'react'
import { Link } from 'react-router-dom'
import { requestDelivery } from '../../api/workspaceApi'
import { deliveryNotice } from '../../utils/deliveryNotice'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import { attachSignature } from '../../utils/signingKey'
import { FileField } from './FilePreview'
import { ownerErrorMessage } from '../../pages/owner/ownerErrors'
import { PAGE_SIZE, statusLabel } from './workspaceData'

export function Page({ kicker, title, back, controls, children }) {
  const heading = useId()
  return (
    <section className="lv-owner-page" aria-labelledby={heading}>
      {back && <Link className="lv-work-back" to={back.to}>← {back.label}</Link>}
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">{kicker}</p>
          <h1 id={heading}>{title}</h1>
        </div>
        {controls}
      </div>
      {children}
    </section>
  )
}

export function Badge({ status }) {
  return status && <span className="lv-badge lv-on">{statusLabel(status)}</span>
}

export function DataState({ query, children }) {
  if (query.error) {
    return (
      <div className="lv-alert" role="alert">
        {ownerErrorMessage(query.error)}{' '}
        <button type="button" className="lv-linkbtn" onClick={query.reload}>Thử lại</button>
      </div>
    )
  }
  if (query.data === undefined) return <p className="lv-loading" role="status"><span className="lv-spinner" aria-hidden="true" /> Đang tải...</p>
  return children(query.data)
}

export function Feedback({ action }) {
  return (
    <>
      {action.error && <p className="lv-alert" role="alert">{ownerErrorMessage(action.error)}</p>}
      {action.notice && <p className="lv-notice" role="status">{action.notice}</p>}
    </>
  )
}

export function Pager({ page, setPage, count, total, loading }) {
  if (page === 1 && count < PAGE_SIZE) return null
  return (
    <nav className="lv-pager" aria-label="Phân trang">
      <button className="lv-btn lv-ghost" type="button" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>Trang trước</button>
      <span aria-live="polite">Trang {page}</span>
      <button className="lv-btn lv-ghost" type="button" disabled={loading || (total == null ? count < PAGE_SIZE : page * PAGE_SIZE >= total)} onClick={() => setPage(page + 1)}>Trang sau</button>
    </nav>
  )
}

export function Field({ label, as: Tag = 'input', children, ...props }) {
  const id = useId()
  return (
    <div className="lv-field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} {...props}>{children}</Tag>
    </div>
  )
}

export function ActionForm({ label, onSubmit, busy, children, submit = label }) {
  return (
    <form aria-label={label} className="lv-work-form" onSubmit={(event) => {
      event.preventDefault()
      const form = event.currentTarget
      const data = new FormData(form)
      // Có khóa ký đang nạp thì tự ký tệp; lỗi ký không chặn việc gửi (BE quyết định có bắt buộc chữ ký hay không)
      attachSignature(data).catch(() => {}).then(() => onSubmit(data)).then((ok) => { if (ok) form.reset() })
    }}>
      <fieldset disabled={busy}>
        {children}
        <button type="submit" className="lv-btn lv-gold">{busy ? 'Đang xử lý…' : submit}</button>
      </fieldset>
    </form>
  )
}

// Ô chọn tệp tài liệu kèm nút xem trước. Chữ ký do hệ thống tự ký bằng khóa đã nạp (không chọn tay)
export function DocumentFields({ fileLabel = 'Tệp tài liệu', fileName = 'File' }) {
  return <FileField label={fileLabel} name={fileName} accept=".pdf,.png,.jpg,.jpeg,.txt" required />
}

export function Documents({ items, path, sealed = false }) {
  const action = useWorkspaceAction()
  if (!items?.length) return <p className="lv-empty">Chưa có tài liệu.</p>
  return (
    <>
      <Feedback action={action} />
      <ul className="lv-work-list">
        {items.map((doc) => (
          <li key={doc.documentId}>
            <span>
              {doc.fileName}
              {doc.purpose === 'DeathCertificate' && <small>Giấy chứng tử</small>}
              {typeof doc.signatureValid === 'boolean' && (
                <small>{doc.signatureValid ? 'Chữ ký hợp lệ' : 'Không có chữ ký hợp lệ'}</small>
              )}
            </span>
            {sealed
              ? <small>Tài liệu niêm phong</small>
              : <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => action.run(() => requestDelivery(path + '/' + doc.documentId + '/content'), deliveryNotice)}>Gửi về email</button>}
          </li>
        ))}
      </ul>
    </>
  )
}
