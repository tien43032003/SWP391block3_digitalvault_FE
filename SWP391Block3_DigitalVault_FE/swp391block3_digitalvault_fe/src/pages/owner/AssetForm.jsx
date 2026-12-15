import { useId, useState } from 'react'
import { Lock } from 'lucide-react'
import { FileField, FilePreviewModal } from '../../components/workspace/FilePreview'
import { validateAsset } from './ownerValidation'
import { useAssetTypes } from './assetTypes'
import { ALL_FILES, ASSET_FIELDS, fileError, plainDescription, secretFile } from './assetFields'
import PasswordInput from './PasswordInput'
import './assetForm.css'

// Form dùng chung cho thêm và sửa tài sản. Có `vaults` thì hiện ô chọn két; không thì két lấy từ initial.vaultId. Thành công thì cha đóng form; thất bại thì form mở lại cho bấm tiếp
function AssetForm({
  vaults,
  initial = {},
  label = 'Thêm tài sản',
  submitLabel = 'Lưu tài sản',
  onSubmit,
  onCancel,
  withAttachments = false,
}) {
  const id = useId()
  const [vaultId, setVaultId] = useState(initial.vaultId ?? '')
  const [name, setName] = useState(initial.name ?? '')
  const [type, setType] = useState(initial.type ?? '')
  const [description, setDescription] = useState(initial.description ?? '')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [values, setValues] = useState({})
  const [chosen, setChosen] = useState({})
  // Giá trị nhập lại của các ô mật khẩu: chỉ để đối chiếu, không lưu vào tệp bí mật
  const [confirms, setConfirms] = useState({})
  const types = useAssetTypes()
  // Loại cũ không còn trong danh mục thì bắt chọn lại
  const selectedType = types.some((item) => item.code === type) ? type : ''
  // Loại có form riêng chỉ áp dụng khi thêm mới; loại admin tự thêm dùng form chung
  const fields = withAttachments ? ASSET_FIELDS[selectedType] : undefined
  // Tệp nội dung bảo mật sẽ gửi đi, dựng sẵn để người dùng xem trước
  const secretPreview = fields ? secretFile(fields.secret, values) : null
  const [previewSecret, setPreviewSecret] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const text = fields ? plainDescription(fields.plain, values) : description.trim()
    const secret = fields && secretFile(fields.secret, values)
    // Chỉ lấy tệp của những ô đang hiện
    const inputs = [...(fields?.secret.filter((field) => field.kind === 'file').map((field) => field.label) ?? []), 'attachments']
    const files = [...(secret ? [secret] : []), ...inputs.flatMap((key) => chosen[key] ?? [])]

    const found = validateAsset({ vaultId, name, type: selectedType, description: text })
    const badFile = withAttachments && fileError(files)
    if (badFile) found.files = badFile
    for (const field of fields?.secret.filter((item) => item.kind === 'password') ?? []) {
      if ((values[field.label] ?? '') !== (confirms[field.label] ?? '')) found[`confirm-${field.label}`] = 'Nhập lại không khớp'
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const asset = {
      vaultId: Number(vaultId),
      name: name.trim(),
      type: selectedType,
      description: text || null,
    }
    const ok = await (withAttachments ? onSubmit(asset, files) : onSubmit(asset))
    if (!ok) setSubmitting(false)
  }

  const describedBy = (field) => (errors[field] ? `${id}-${field}-error` : undefined)
  const fieldError = (field) =>
    errors[field] && (
      <p id={`${id}-${field}-error`} className="lv-field-error">
        {errors[field]}
      </p>
    )

  // Đổi loại thì bỏ dữ liệu đã nhập của loại trước, giữ lại giấy tờ kèm theo
  const changeType = (next) => {
    setType(next)
    setValues({})
    setConfirms({})
    setChosen(({ attachments }) => ({ attachments }))
  }

  const fileInput = (key, label, accept) => (
    <FileField
      key={key === 'attachments' ? key : `${selectedType}-${key}`}
      label={label}
      multiple
      accept={accept}
      disabled={submitting}
      onFilesChange={(list) => setChosen((current) => ({ ...current, [key]: list }))}
    />
  )

  const typedInput = (field) => {
    if (field.kind === 'file') return fileInput(field.label, field.label, field.accept)
    const fieldId = `${id}-${field.label}`
    if (field.kind === 'password') return passwordInputs(field, fieldId)
    const Tag = field.kind === 'textarea' ? 'textarea' : 'input'
    return (
      <div className="lv-field" key={`${selectedType}-${field.label}`}>
        <label htmlFor={fieldId}>{field.label}</label>
        <Tag
          id={fieldId}
          {...(Tag === 'textarea' ? { rows: 2 } : { type: field.kind })}
          maxLength={1000}
          placeholder={field.hint}
          autoComplete="off"
          value={values[field.label] ?? ''}
          onChange={(event) => setValues({ ...values, [field.label]: event.target.value })}
          readOnly={submitting}
        />
      </div>
    )
  }

  const passwordInputs = (field, fieldId) => {
    const errorKey = `confirm-${field.label}`
    const confirmLabel = `Nhập lại ${field.label.toLowerCase()}`
    return (
      <div key={`${selectedType}-${field.label}`}>
        <div className="lv-field">
          <label htmlFor={fieldId}>{field.label}</label>
          <PasswordInput id={fieldId} label={field.label} value={values[field.label] ?? ''} readOnly={submitting}
            onChange={(event) => setValues({ ...values, [field.label]: event.target.value })} />
        </div>
        <div className="lv-field">
          <label htmlFor={`${fieldId}-confirm`}>{confirmLabel}</label>
          <PasswordInput id={`${fieldId}-confirm`} label={confirmLabel} value={confirms[field.label] ?? ''} readOnly={submitting}
            onChange={(event) => setConfirms({ ...confirms, [field.label]: event.target.value })}
            aria-invalid={Boolean(errors[errorKey])} aria-describedby={describedBy(errorKey)} />
          {errors[errorKey] && <p id={`${id}-${errorKey}-error`} className="lv-field-error" role="alert">{errors[errorKey]}</p>}
        </div>
      </div>
    )
  }

  return (
    <form className="lv-vault-form lv-asset-form" aria-label={label} onSubmit={handleSubmit} noValidate>
      <div className="lv-asset-top">
        {vaults && (
          <div className="lv-field">
            <label htmlFor={`${id}-vaultId`}>Két chứa</label>
            <select
              id={`${id}-vaultId`}
              value={vaultId}
              onChange={(event) => setVaultId(event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(errors.vaultId)}
              aria-describedby={describedBy('vaultId')}
            >
              <option value="">Chọn két...</option>
              {vaults.map((vault) => (
                <option key={vault.vaultId} value={vault.vaultId}>
                  {vault.name}
                </option>
              ))}
            </select>
            {fieldError('vaultId')}
          </div>
        )}
        <div className="lv-field">
          <label htmlFor={`${id}-name`}>Tên tài sản</label>
          <input
            id={`${id}-name`}
            type="text"
            maxLength={100}
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            readOnly={submitting}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={describedBy('name')}
          />
          {fieldError('name')}
        </div>
        <div className="lv-field">
          <label htmlFor={`${id}-type`}>Loại tài sản</label>
          <select
            id={`${id}-type`}
            value={selectedType}
            onChange={(event) => changeType(event.target.value)}
            disabled={submitting}
            aria-invalid={Boolean(errors.type)}
            aria-describedby={describedBy('type')}
          >
            <option value="">Chọn loại tài sản</option>
            {types.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          {fieldError('type')}
        </div>
      </div>
      {fields ? (
        <div className="lv-asset-columns">
          <fieldset className="lv-asset-column lv-asset-group">
            <legend>Thông tin chung</legend>
            {fields.plain.map(typedInput)}
            {fieldError('description')}
          </fieldset>
          <fieldset className="lv-asset-column lv-asset-group lv-asset-secret">
            <legend><Lock size={14} aria-hidden="true" /> Nội dung được mã hóa</legend>
            {fields.secret.map(typedInput)}
            {secretPreview && (
              <button type="button" className="lv-btn lv-ghost" onClick={() => setPreviewSecret(true)}>Xem trước nội dung bảo mật</button>
            )}
          </fieldset>
        </div>
      ) : (
        <div className="lv-field">
          <label htmlFor={`${id}-description`}>Mô tả</label>
          <textarea
            id={`${id}-description`}
            rows={3}
            maxLength={4000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            readOnly={submitting}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={describedBy('description')}
          />
          {fieldError('description')}
        </div>
      )}
      {withAttachments && (
        <div className="lv-asset-attach">
          {fileInput('attachments', 'Giấy tờ kèm theo (không bắt buộc)', ALL_FILES)}
          <p className="lv-asset-hint">PDF, PNG, JPG, TXT, tối đa 10 MB mỗi tệp. Được mã hóa; xem và thêm tiếp ở trang chi tiết tài sản.</p>
          {fieldError('files')}
        </div>
      )}
      {previewSecret && secretPreview && <FilePreviewModal file={secretPreview} onClose={() => setPreviewSecret(false)} />}
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Đang lưu...' : submitLabel}
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

export default AssetForm
