import { useId, useState } from 'react'
import { FileField, FilePreviewModal } from '../../components/workspace/FilePreview'
import { validateAsset } from './ownerValidation'
import { useAssetTypes } from './assetTypes'
import { ALL_FILES, ASSET_FIELDS, fileError, plainDescription, secretFile } from './assetFields'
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
    const Tag = field.kind === 'textarea' ? 'textarea' : 'input'
    const fieldId = `${id}-${field.label}`
    return (
      <div className="lv-field" key={`${selectedType}-${field.label}`}>
        <label htmlFor={fieldId}>{field.label}</label>
        <Tag
          id={fieldId}
          {...(Tag === 'textarea' ? { rows: 3 } : { type: field.kind })}
          maxLength={1000}
          placeholder={field.hint}
          autoComplete={field.kind === 'password' ? 'new-password' : 'off'}
          value={values[field.label] ?? ''}
          onChange={(event) => setValues({ ...values, [field.label]: event.target.value })}
          readOnly={submitting}
        />
      </div>
    )
  }

  return (
    <form className="lv-vault-form" aria-label={label} onSubmit={handleSubmit} noValidate>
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
      {fields ? (
        <>
          <fieldset className="lv-asset-group">
            <legend>Thông tin chung</legend>
            {fields.plain.map(typedInput)}
            {fieldError('description')}
          </fieldset>
          <fieldset className="lv-asset-group lv-asset-secret">
            <legend>Nội dung được mã hóa</legend>
            {fields.secret.map(typedInput)}
            {secretPreview && (
              <button type="button" className="lv-btn lv-ghost" onClick={() => setPreviewSecret(true)}>Xem trước nội dung bảo mật</button>
            )}
          </fieldset>
        </>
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
        <>
          {fileInput('attachments', 'Giấy tờ kèm theo (không bắt buộc)', ALL_FILES)}
          <p><small>PDF, PNG, JPG hoặc TXT, tối đa 10 MB mỗi tệp.</small></p>
          {fieldError('files')}
        </>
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
