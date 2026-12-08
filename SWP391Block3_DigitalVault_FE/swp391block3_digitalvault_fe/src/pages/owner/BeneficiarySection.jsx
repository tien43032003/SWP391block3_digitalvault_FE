import { useEffect, useId, useState } from 'react'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage, vietnameseDetail } from './ownerErrors'
import { validateBeneficiary } from './ownerValidation'
import { RELATIONSHIPS, relationshipLabel } from './relationships'

const options = RELATIONSHIPS.map(([value, label]) => (
  <option key={value} value={value}>
    {label}
  </option>
))

// Thông báo riêng cho việc gán/sửa/thu hồi vì mã lỗi của BE mang ý nghĩa khác thông báo chung
function allocationErrorMessage(error, assigning) {
  if (assigning && error?.status === 404) {
    return 'Email này chưa có tài khoản. Hệ thống đã gửi email mời đăng ký; hãy thêm lại sau khi họ đăng ký xong.'
  }
  if (assigning && error?.status === 400) {
    return 'Không thêm được: bạn không thể chỉ định chính mình. Kiểm tra lại email.'
  }
  if (error?.status === 409 && !vietnameseDetail(error)) {
    return 'Không thực hiện được: người này đã được gán, hoặc két đang có hồ sơ bàn giao.'
  }
  return ownerErrorMessage(error)
}

function AssignForm({ onSubmit }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [relationship, setRelationship] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateBeneficiary({ email, relationship })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const ok = await onSubmit({ email: email.trim(), relationship })
    if (!ok) setSubmitting(false)
  }

  const describe = (name) => ({
    id: `${id}-${name}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
  })
  const error = (name) =>
    errors[name] && (
      <p id={`${id}-${name}-error`} className="lv-field-error">
        {errors[name]}
      </p>
    )

  return (
    <form className="lv-vault-form" aria-label="Thêm người đồng sở hữu" onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={`${id}-email`}>Email người đồng sở hữu</label>
        <input {...describe('email')} type="email" value={email} onChange={(event) => setEmail(event.target.value)} readOnly={submitting} />
        {error('email')}
      </div>
      <div className="lv-field">
        <label htmlFor={`${id}-relationship`}>Quan hệ với bạn</label>
        <select {...describe('relationship')} value={relationship} onChange={(event) => setRelationship(event.target.value)} disabled={submitting}>
          <option value="" disabled>
            Chọn quan hệ
          </option>
          {options}
        </select>
        {error('relationship')}
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Đang thêm...' : 'Thêm'}
        </button>
      </div>
    </form>
  )
}

function EditRow({ item, onSubmit, onCancel }) {
  const id = useId()
  const [value, setValue] = useState(item.relationship ?? 'Other')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    const ok = await onSubmit(value)
    if (!ok) setSubmitting(false)
  }

  return (
    <form className="lv-alloc-edit" onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={id}>{`Quan hệ mới của ${item.fullName}`}</label>
        <select id={id} autoFocus value={value} onChange={(event) => setValue(event.target.value)} disabled={submitting}>
          {options}
        </select>
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting}>
          Lưu
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

// Người đồng sở hữu của một tài sản: thêm, đổi quan hệ và xoá.
// editable = false khi tài sản đã thu hồi (chỉ xem)
function BeneficiarySection({ assetId, editable, onChanged }) {
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [mode, setMode] = useState({ type: 'view' }) // view | edit | revoke
  const [busy, setBusy] = useState(false)
  const [formVersion, setFormVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    ownerApi
      .listAllocations(assetId)
      .then((result) => {
        if (!active) return
        setItems(result.items.filter((item) => item.status === 'Active'))
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [assetId, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const openMode = (next) => {
    setNotice('')
    setActionError('')
    setMode(next)
  }

  // Chạy một lệnh ghi: thành công thì đóng form, báo và tải lại; thất bại thì hiện lỗi
  const run = async (command, message, assigning = false) => {
    setNotice('')
    setActionError('')
    try {
      await command()
    } catch (error) {
      setActionError(allocationErrorMessage(error, assigning))
      return false
    }
    setMode({ type: 'view' })
    setNotice(message)
    reload()
    onChanged?.()
    return true
  }

  const handleRevoke = async (item) => {
    if (busy) return
    setBusy(true)
    const ok = await run(() => ownerApi.revokeAllocation(assetId, item.assignmentId), 'Đã xoá người đồng sở hữu.')
    if (!ok) setMode({ type: 'view' })
    setBusy(false)
  }

  return (
    <div className="lv-beneficiaries">
      <h2 className="lv-section-title">Người đồng sở hữu</h2>

      {notice && (
        <p className="lv-notice" role="status">
          {notice}
        </p>
      )}
      {actionError && (
        <div className="lv-alert" role="alert">
          {actionError}
        </div>
      )}

      {loadError ? (
        <div className="lv-alert" role="alert">
          {loadError}{' '}
          <button
            type="button"
            className="lv-linkbtn"
            onClick={() => {
              setLoadError('')
              reload()
            }}
          >
            Thử lại
          </button>
        </div>
      ) : items === null ? (
        <p className="lv-loading">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải người đồng sở hữu...
        </p>
      ) : (
        <>
          {items.length === 0 ? (
            <p className="lv-empty">Tài sản này chưa có người đồng sở hữu.</p>
          ) : (
            <ul className="lv-doc-list" aria-label="Người đồng sở hữu">
              {items.map((item) => (
                <li key={item.assignmentId} className="lv-doc-item">
                  {mode.type === 'edit' && mode.id === item.assignmentId ? (
                    <EditRow
                      item={item}
                      onSubmit={(value) =>
                        run(() => ownerApi.changeRelationship(assetId, item.assignmentId, value), 'Đã cập nhật quan hệ.')
                      }
                      onCancel={() => openMode({ type: 'view' })}
                    />
                  ) : (
                    <>
                      <div>
                        <b>{item.fullName}</b>
                        <span className="lv-doc-type">{relationshipLabel(item.relationship)}</span>
                      </div>
                      {editable && mode.type === 'revoke' && mode.id === item.assignmentId ? (
                        <div className="lv-confirm" role="group" aria-label="Xác nhận xoá người đồng sở hữu">
                          <p>Xoá người này khỏi tài sản?</p>
                          <div className="lv-actions">
                            <button
                              type="button"
                              className="lv-btn lv-gold"
                              onClick={() => handleRevoke(item)}
                              disabled={busy}
                            >
                              Xác nhận
                            </button>
                            <button
                              type="button"
                              className="lv-btn lv-ghost"
                              onClick={() => openMode({ type: 'view' })}
                              disabled={busy}
                            >
                              Không
                            </button>
                          </div>
                        </div>
                      ) : (
                        editable && (
                          <div className="lv-actions">
                            <button
                              type="button"
                              className="lv-btn lv-ghost"
                              aria-label={`Sửa quan hệ của ${item.fullName}`}
                              onClick={() => openMode({ type: 'edit', id: item.assignmentId })}
                            >
                              Sửa quan hệ
                            </button>
                            <button
                              type="button"
                              className="lv-btn lv-ghost"
                              aria-label={`Xoá người đồng sở hữu ${item.fullName}`}
                              onClick={() => openMode({ type: 'revoke', id: item.assignmentId })}
                            >
                              Xoá
                            </button>
                          </div>
                        )
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          {editable && (
            <div className="lv-alloc-add">
              <AssignForm
                key={formVersion}
                onSubmit={async (values) => {
                  const ok = await run(() => ownerApi.assignBeneficiary(assetId, values), 'Đã thêm người đồng sở hữu.', true)
                  if (ok) setFormVersion((v) => v + 1)
                  return ok
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default BeneficiarySection
