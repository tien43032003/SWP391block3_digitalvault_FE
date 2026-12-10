import { useCallback, useId, useState } from 'react'
import * as ownerApi from '../../api/ownerApi'
import { Badge, DataState } from '../../components/workspace/WorkspaceUi'
import { loadAllPages } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'
import { beneficiaryLabel } from './beneficiaryModel'
import { ownerErrorMessage, vietnameseDetail } from './ownerErrors'
import { validateBeneficiary } from './ownerValidation'
import { RELATIONSHIPS } from './relationships'

const options = RELATIONSHIPS.map(([value, label]) => <option key={value} value={value}>{label}</option>)

function changeErrorMessage(error, assigning) {
  const detail = error?.response?.data?.detail
  if (assigning && error?.status === 404) {
    if (detail && !/mời đăng ký/i.test(detail)) return 'Không tìm thấy tài khoản người thụ hưởng hoặc tài sản đã thay đổi.'
    return 'Email này chưa có tài khoản. Hệ thống đã gửi email mời đăng ký; hãy thêm lại sau khi họ đăng ký xong.'
  }
  if (vietnameseDetail(error)) return ownerErrorMessage(error)
  if (assigning && error?.status === 400) {
    return 'Không thêm được: bạn không thể chỉ định chính mình. Kiểm tra lại email.'
  }
  if (error?.status === 409) {
    return 'Không thực hiện được: người này đã được gán, hoặc két đang có hồ sơ bàn giao.'
  }
  return ownerErrorMessage(error)
}

function AssignForm({ name, busy, onSubmit }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [value, setValue] = useState('')
  const [errors, setErrors] = useState({})
  const disabled = busy

  async function handleSubmit(event) {
    event.preventDefault()
    if (disabled) return
    const found = validateBeneficiary({ email, relationship: value })
    setErrors(found)
    if (Object.keys(found).length > 0) return
    if (await onSubmit({ email: email.trim(), relationship: value })) {
      setEmail('')
      setValue('')
    }
  }

  return (
    <form className="lv-vault-form" aria-label={'Thêm ' + name} onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={id + '-email'}>{'Email ' + name}</label>
        <input id={id + '-email'} type="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={disabled}
          aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? id + '-email-error' : undefined} />
        {errors.email && <p id={id + '-email-error'} className="lv-field-error">{errors.email}</p>}
      </div>
      <div className="lv-field">
        <label htmlFor={id + '-relationship'}>Quan hệ với bạn</label>
        <select id={id + '-relationship'} value={value} onChange={(event) => setValue(event.target.value)} disabled={disabled}
          aria-invalid={Boolean(errors.relationship)} aria-describedby={errors.relationship ? id + '-relationship-error' : undefined}>
          <option value="" disabled>Chọn quan hệ</option>
          {options}
        </select>
        {errors.relationship && <p id={id + '-relationship-error'} className="lv-field-error">{errors.relationship}</p>}
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={disabled}>{busy ? 'Đang xử lý...' : 'Thêm'}</button>
      </div>
    </form>
  )
}

function EditRow({ item, busy, onSubmit, onCancel }) {
  const id = useId()
  const [value, setValue] = useState(item.relationship ?? 'Other')

  function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    onSubmit(value)
  }

  return (
    <form className="lv-alloc-edit" onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={id}>{'Quan hệ mới của ' + item.fullName}</label>
        <select id={id} autoFocus value={value} onChange={(event) => setValue(event.target.value)} disabled={busy}>{options}</select>
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={busy}>Lưu</button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
      </div>
    </form>
  )
}

export default function BeneficiarySection({ assetId, editable, onChanged }) {
  const query = useWorkspaceData(useCallback(
    () => loadAllPages((params) => ownerApi.listAllocations(assetId, params)),
    [assetId],
  ))
  const [mode, setMode] = useState({ type: 'view' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const title = 'Người đồng sở hữu'
  const name = title.toLowerCase()
  const fieldName = 'quan hệ'
  const blocked = busy || query.loading

  function openMode(next) {
    setNotice('')
    setActionError('')
    setMode(next)
  }

  async function run(command, message, assigning = false) {
    if (blocked) return false
    setBusy(true)
    setNotice('')
    setActionError('')
    try {
      await command()
      setMode({ type: 'view' })
      setNotice(message)
      query.reload()
      onChanged?.()
      return true
    } catch (error) {
      setActionError(changeErrorMessage(error, assigning))
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lv-beneficiaries">
      <h2 className="lv-section-title">{title}</h2>
      {notice && <p className="lv-notice" role="status">{notice}</p>}
      {actionError && <div className="lv-alert" role="alert">{actionError}</div>}
      <DataState query={query}>{(all) => {
        const items = all.filter((item) => ['Active', 'Pending'].includes(item.status))
        return (
          <>
            {items.length === 0 ? <p className="lv-empty">{'Tài sản này chưa có ' + name + '.'}</p> : (
              <ul className="lv-doc-list" aria-label={title}>
                {items.map((item) => (
                  <li key={item.assignmentId} className="lv-doc-item">
                    {mode.type === 'edit' && mode.id === item.assignmentId ? (
                      <EditRow item={item} busy={blocked}
                        onSubmit={(value) => run(() => ownerApi.changeRelationship(assetId, item.assignmentId, value), 'Đã cập nhật ' + fieldName + '.')}
                        onCancel={() => openMode({ type: 'view' })} />
                    ) : (
                      <>
                        <div>
                          <b>{item.fullName}</b>
                          <span className="lv-doc-type">{beneficiaryLabel(item)}</span>
                          {item.status === 'Pending' && <Badge status={item.status} />}
                        </div>
                        {editable && item.status === 'Active' && (
                          mode.type === 'revoke' && mode.id === item.assignmentId ? (
                            <div className="lv-confirm" role="group" aria-label={'Xác nhận xoá ' + name}>
                              <p>Xoá người này khỏi tài sản?</p>
                              <div className="lv-actions">
                                <button type="button" className="lv-btn lv-gold" disabled={blocked} onClick={() => run(
                                  () => ownerApi.revokeAllocation(assetId, item.assignmentId), 'Đã xoá ' + name + '.',
                                )}>Xác nhận</button>
                                <button type="button" className="lv-btn lv-ghost" disabled={blocked} onClick={() => openMode({ type: 'view' })}>Không</button>
                              </div>
                            </div>
                          ) : (
                            <div className="lv-actions">
                              <button type="button" className="lv-btn lv-ghost" disabled={blocked}
                                aria-label={'Sửa ' + fieldName + ' của ' + item.fullName}
                                onClick={() => openMode({ type: 'edit', id: item.assignmentId })}>{'Sửa ' + fieldName}</button>
                              <button type="button" className="lv-btn lv-ghost" disabled={blocked}
                                aria-label={'Xoá ' + name + ' ' + item.fullName}
                                onClick={() => openMode({ type: 'revoke', id: item.assignmentId })}>Xoá</button>
                            </div>
                          )
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {editable && mode.type === 'view' && <div className="lv-alloc-add">
              <AssignForm key={title} name={name} busy={blocked}
                onSubmit={(values) => run(() => ownerApi.assignBeneficiary(assetId, values), 'Đã thêm ' + name + '.', true)} />
            </div>}
          </>
        )
      }}</DataState>
    </div>
  )
}
