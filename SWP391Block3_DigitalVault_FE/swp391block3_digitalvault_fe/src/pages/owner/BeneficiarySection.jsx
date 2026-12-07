import { useEffect, useId, useState } from 'react'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import { parseAllocation, validateAllocation, validateBeneficiary } from './ownerValidation'

// Làm tròn 2 chữ số để cộng số thập phân không ra 39.99999
const round = (value) => Math.round(value * 100) / 100

// Thông báo riêng cho việc gán/sửa/thu hồi vì mã lỗi của BE mang ý nghĩa khác thông báo chung
function allocationErrorMessage(error, assigning) {
  if (assigning && error?.status === 404) {
    return 'Email này chưa có tài khoản. Hệ thống đã gửi email mời đăng ký; hãy gán lại sau khi họ đăng ký xong.'
  }
  if (assigning && error?.status === 400) {
    return 'Không gán được: bạn không thể chỉ định chính mình. Kiểm tra lại email và tỷ lệ.'
  }
  if (error?.status === 409) {
    return 'Không thực hiện được: người này đã được gán, tổng tỷ lệ vượt 100%, hoặc két đang có hồ sơ bàn giao.'
  }
  return ownerErrorMessage(error)
}

function AssignForm({ max, onSubmit, onCancel }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [allocation, setAllocation] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateBeneficiary({ email, allocation }, max)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const ok = await onSubmit({ email: email.trim(), allocation: parseAllocation(allocation) })
    if (!ok) setSubmitting(false)
  }

  const field = (name, label, value, onChange, props) => (
    <div className="lv-field">
      <label htmlFor={`${id}-${name}`}>{label}</label>
      <input
        id={`${id}-${name}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={submitting}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
        {...props}
      />
      {errors[name] && (
        <p id={`${id}-${name}-error`} className="lv-field-error">
          {errors[name]}
        </p>
      )}
    </div>
  )

  return (
    <form className="lv-vault-form" aria-label="Gán người thụ hưởng" onSubmit={handleSubmit} noValidate>
      {field('email', 'Email người thụ hưởng', email, setEmail, { type: 'email', autoFocus: true })}
      {field('allocation', 'Tỷ lệ (%)', allocation, setAllocation, { type: 'text', inputMode: 'decimal' })}
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Đang gán...' : 'Gán'}
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

function EditRow({ item, max, onSubmit, onCancel }) {
  const id = useId()
  const [value, setValue] = useState(String(item.allocation))
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateAllocation(value, max)
    setError(found)
    if (found) return

    setSubmitting(true)
    const ok = await onSubmit(parseAllocation(value))
    if (!ok) setSubmitting(false)
  }

  return (
    <form className="lv-alloc-edit" onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={id}>{`Tỷ lệ mới của ${item.fullName} (%)`}</label>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          readOnly={submitting}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error && (
          <p id={`${id}-error`} className="lv-field-error">
            {error}
          </p>
        )}
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting}>
          Lưu tỷ lệ
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

// Người thụ hưởng của một tài sản: tổng tỷ lệ, gán mới, sửa và thu hồi.
// editable = false khi tài sản đã thu hồi (chỉ xem)
function BeneficiarySection({ assetId, editable }) {
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [mode, setMode] = useState({ type: 'view' }) // view | add | edit | revoke
  const [busy, setBusy] = useState(false)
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
    return true
  }

  const handleRevoke = async (item) => {
    if (busy) return
    setBusy(true)
    const ok = await run(() => ownerApi.revokeAllocation(assetId, item.assignmentId), 'Đã thu hồi phân bổ.')
    if (!ok) setMode({ type: 'view' })
    setBusy(false)
  }

  const total = round((items ?? []).reduce((sum, item) => sum + item.allocation, 0))
  const remaining = round(Math.max(0, 100 - total))

  return (
    <div className="lv-beneficiaries">
      <h2 className="lv-section-title">Người thụ hưởng</h2>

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
          <span className="lv-spinner" aria-hidden="true" /> Đang tải người thụ hưởng...
        </p>
      ) : (
        <>
          <p className="lv-alloc-total">{`Đã phân bổ ${total}% · còn ${remaining}%`}</p>
          <div
            className="lv-alloc-bar"
            role="progressbar"
            aria-label="Tổng tỷ lệ đã phân bổ"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={total}
          >
            <span style={{ width: `${Math.min(total, 100)}%` }} />
          </div>

          {items.length === 0 ? (
            <p className="lv-empty">Tài sản này chưa có người thụ hưởng.</p>
          ) : (
            <ul className="lv-doc-list" aria-label="Người thụ hưởng">
              {items.map((item) => (
                <li key={item.assignmentId} className="lv-doc-item">
                  {mode.type === 'edit' && mode.id === item.assignmentId ? (
                    <EditRow
                      item={item}
                      max={round(remaining + item.allocation)}
                      onSubmit={(value) =>
                        run(() => ownerApi.changeAllocation(assetId, item.assignmentId, value), 'Đã cập nhật tỷ lệ.')
                      }
                      onCancel={() => openMode({ type: 'view' })}
                    />
                  ) : (
                    <>
                      <div>
                        <b>{item.fullName}</b>
                        <span className="lv-doc-type">{item.allocation}%</span>
                      </div>
                      {editable && mode.type === 'revoke' && mode.id === item.assignmentId ? (
                        <div className="lv-confirm" role="group" aria-label="Xác nhận thu hồi phân bổ">
                          <p>Thu hồi phân bổ của người này?</p>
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
                              aria-label={`Sửa tỷ lệ của ${item.fullName}`}
                              onClick={() => openMode({ type: 'edit', id: item.assignmentId })}
                            >
                              Sửa tỷ lệ
                            </button>
                            <button
                              type="button"
                              className="lv-btn lv-ghost"
                              aria-label={`Thu hồi phân bổ của ${item.fullName}`}
                              onClick={() => openMode({ type: 'revoke', id: item.assignmentId })}
                            >
                              Thu hồi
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

          {editable && remaining > 0 && mode.type !== 'add' && (
            <div className="lv-actions lv-asset-actions lv-alloc-add">
              <button type="button" className="lv-btn lv-gold" onClick={() => openMode({ type: 'add' })}>
                Thêm người thụ hưởng
              </button>
            </div>
          )}
          {editable && mode.type === 'add' && (
            <AssignForm
              max={remaining}
              onSubmit={(values) =>
                run(() => ownerApi.assignBeneficiary(assetId, values), 'Đã gán người thụ hưởng.', true)
              }
              onCancel={() => openMode({ type: 'view' })}
            />
          )}
        </>
      )}
    </div>
  )
}

export default BeneficiarySection
