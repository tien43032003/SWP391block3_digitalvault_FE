import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import { validateAsset } from './ownerValidation'
import '../auth/auth.css'
import './owner.css'

const PAGE_SIZE = 20
const VAULT_PAGE_SIZE = 50

const STATUS_LABELS = { Active: 'Đang hoạt động', Closed: 'Đã đóng' }

// Form thêm tài sản. Chỉ cho chọn két đang hoạt động. Thành công thì cha đóng form; thất bại thì form mở lại cho bấm tiếp
function AssetForm({ vaults, onSubmit, onCancel }) {
  const id = useId()
  const [vaultId, setVaultId] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const found = validateAsset({ vaultId, name, type, description })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    const ok = await onSubmit({
      vaultId: Number(vaultId),
      name: name.trim(),
      type: type.trim(),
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
    <form className="lv-vault-form" aria-label="Thêm tài sản" onSubmit={handleSubmit} noValidate>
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
        <input
          id={`${id}-type`}
          type="text"
          maxLength={50}
          value={type}
          onChange={(event) => setType(event.target.value)}
          readOnly={submitting}
          aria-invalid={Boolean(errors.type)}
          aria-describedby={describedBy('type')}
        />
        <p className="lv-hint-text">Ví dụ: Bank, Crypto, Insurance. Chỉ dùng chữ không dấu.</p>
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
          {submitting ? 'Đang lưu...' : 'Lưu tài sản'}
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

// Danh sách tài sản của Chủ sở hữu: lọc theo két, phân trang, thêm tài sản mới.
// Header, footer, <main> do PublicLayout cấp; thanh điều hướng con do OwnerArea cấp
function AssetsPage() {
  const filterId = useId()
  const [vaults, setVaults] = useState([])
  const [assets, setAssets] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [vaultFilter, setVaultFilter] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  // Danh sách két để lọc và để chọn khi thêm tài sản. Lỗi ở đây chỉ làm trống danh sách chọn, không chặn trang
  useEffect(() => {
    let active = true
    ownerApi
      .listVaults({ page: 1, pageSize: VAULT_PAGE_SIZE })
      .then((result) => {
        if (active) setVaults(result.items)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // Tải tài sản mỗi khi đổi bộ lọc, đổi trang hoặc cần tải lại
  useEffect(() => {
    let active = true
    ownerApi
      .listAssets({ vaultId: vaultFilter ? Number(vaultFilter) : undefined, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return
        setAssets(result.items)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setAssets(null)
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [vaultFilter, page, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const retry = () => {
    setLoadError('')
    setAssets(null)
    reload()
  }

  const changeFilter = (event) => {
    setVaultFilter(event.target.value)
    setPage(1)
  }

  const openCreate = () => {
    setNotice('')
    setActionError('')
    setCreating(true)
  }

  const handleCreate = async (values) => {
    setNotice('')
    setActionError('')
    try {
      await ownerApi.createAsset(values)
    } catch (error) {
      setActionError(ownerErrorMessage(error))
      return false
    }
    setCreating(false)
    setNotice(`Đã thêm tài sản "${values.name}".`)
    setPage(1)
    reload()
    return true
  }

  const activeVaults = vaults.filter((vault) => vault.status === 'Active')

  return (
    <section className="lv-owner-page" aria-labelledby="assets-title">
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">Chủ sở hữu</p>
          <h1 id="assets-title">Tài sản của bạn</h1>
        </div>
        {!creating && (
          <button type="button" className="lv-btn lv-gold" onClick={openCreate}>
            Thêm tài sản
          </button>
        )}
      </div>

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

      {creating && <AssetForm vaults={activeVaults} onSubmit={handleCreate} onCancel={() => setCreating(false)} />}

      <div className="lv-filter">
        <label htmlFor={`${filterId}-vault`}>Lọc theo két</label>
        <select id={`${filterId}-vault`} value={vaultFilter} onChange={changeFilter}>
          <option value="">Tất cả két</option>
          {vaults.map((vault) => (
            <option key={vault.vaultId} value={vault.vaultId}>
              {vault.name}
            </option>
          ))}
        </select>
      </div>

      {loadError ? (
        <div className="lv-alert" role="alert">
          {loadError}{' '}
          <button type="button" className="lv-linkbtn" onClick={retry}>
            Thử lại
          </button>
        </div>
      ) : assets === null ? (
        <p className="lv-loading" role="status">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải danh sách tài sản...
        </p>
      ) : assets.length === 0 ? (
        <p className="lv-empty">Chưa có tài sản nào. Hãy thêm tài sản đầu tiên vào một két.</p>
      ) : (
        <>
          <ul className="lv-vault-list" aria-label="Danh sách tài sản">
            {assets.map((asset) => (
              <li key={asset.assetId} className="lv-vault-item">
                <div className="lv-vault-main">
                  <h2>
                    <Link to={`/owner/assets/${asset.assetId}`}>{asset.name}</Link>
                  </h2>
                  {asset.description && <p>{asset.description}</p>}
                  <div className="lv-doc-tags">
                    <span className="lv-badge">{asset.type}</span>
                    <span className={`lv-badge${asset.status === 'Active' ? ' lv-on' : ''}`}>
                      {STATUS_LABELS[asset.status] ?? asset.status}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="lv-pager">
            <button type="button" className="lv-btn lv-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Trang trước
            </button>
            <span aria-live="polite">Trang {page}</span>
            <button
              type="button"
              className="lv-btn lv-ghost"
              disabled={assets.length < PAGE_SIZE}
              onClick={() => setPage((p) => p + 1)}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export default AssetsPage
