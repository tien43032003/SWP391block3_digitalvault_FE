import { useId, useState } from 'react'
import { validateAsset } from './ownerValidation'
import { useAssetTypes } from './assetTypes'

// Form dùng chung cho thêm và sửa tài sản. Có `vaults` thì hiện ô chọn két; không thì két lấy từ initial.vaultId. Thành công thì cha đóng form; thất bại thì form mở lại cho bấm tiếp
function AssetForm({
  vaults,
  initial = {},
  label = 'Thêm tài sản',
  submitLabel = 'Lưu tài sản',
  onSubmit,
  onCancel,
}) {
  const id = useId()
  const [vaultId, setVaultId] = useState(initial.vaultId ?? '')
  const [name, setName] = useState(initial.name ?? '')
  const [type, setType] = useState(initial.type ?? '')
  const [description, setDescription] = useState(initial.description ?? '')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const types = useAssetTypes()
  // Loại cũ không còn trong danh mục thì bắt chọn lại
  const selectedType = types.some((item) => item.code === type) ? type : ''

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateAsset({ vaultId, name, type: selectedType, description })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const ok = await onSubmit({
      vaultId: Number(vaultId),
      name: name.trim(),
      type: selectedType,
      description: description.trim() || null,
    })
    if (!ok) setSubmitting(false)
  }

  const describedBy = (field) => (errors[field] ? `${id}-${field}-error` : undefined)
  const fieldError = (field) =>
    errors[field] && (
      <p id={`${id}-${field}-error`} className="lv-field-error">
        {errors[field]}
      </p>
    )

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
          onChange={(event) => setType(event.target.value)}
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
