import { useId, useState } from 'react'
import { validateVault } from './ownerValidation'

// Form dùng chung cho tạo và sửa két. Thành công thì cha đóng form; thất bại thì form mở lại cho bấm tiếp
function VaultForm({ label, initial = {}, submitLabel, onSubmit, onCancel }) {
  const id = useId()
  const [name, setName] = useState(initial.name ?? '')
  const [description, setDescription] = useState(initial.description ?? '')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateVault({ name, description })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const ok = await onSubmit({ name: name.trim(), description: description.trim() || null })
    if (!ok) setSubmitting(false)
  }

  const field = (key, text, value, onChange, Tag, props) => (
    <div className="lv-field">
      <label htmlFor={`${id}-${key}`}>{text}</label>
      <Tag
        id={`${id}-${key}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={submitting}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
        {...props}
      />
      {errors[key] && (
        <p id={`${id}-${key}-error`} className="lv-field-error">
          {errors[key]}
        </p>
      )}
    </div>
  )

  return (
    <form aria-label={label} onSubmit={handleSubmit} noValidate>
      {field('name', 'Tên két', name, setName, 'input', { type: 'text', maxLength: 100, autoFocus: true })}
      {field('description', 'Mô tả', description, setDescription, 'textarea', { rows: 3, maxLength: 500 })}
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

export default VaultForm
