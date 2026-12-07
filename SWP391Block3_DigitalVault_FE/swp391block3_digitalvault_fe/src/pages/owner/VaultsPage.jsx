import { useEffect, useId, useState } from 'react'
import { Navigate, NavLink, Outlet, useMatch } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import { validateVault } from './ownerValidation'
import '../auth/auth.css'
import './owner.css'

const PAGE_SIZE = 20

const STATUS_LABELS = { Active: 'Đang hoạt động', Closed: 'Đã đóng' }

// Form dùng chung cho tạo và sửa két. Thành công thì cha đóng form; thất bại thì cha hiện lỗi và form mở lại cho bấm tiếp
function VaultForm({ label, initial, submitLabel, pendingLabel, onSubmit, onCancel }) {
  const id = useId()
  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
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

  return (
    <form className="lv-vault-form" aria-label={label} onSubmit={handleSubmit} noValidate>
      <div className="lv-field">
        <label htmlFor={`${id}-name`}>Tên két</label>
        <input
          id={`${id}-name`}
          type="text"
          maxLength={100}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          readOnly={submitting}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
        />
        {errors.name && (
          <p id={`${id}-name-error`} className="lv-field-error">
            {errors.name}
          </p>
        )}
      </div>
      <div className="lv-field">
        <label htmlFor={`${id}-description`}>Mô tả</label>
        <textarea
          id={`${id}-description`}
          rows={3}
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          readOnly={submitting}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? `${id}-description-error` : undefined}
        />
        {errors.description && (
          <p id={`${id}-description-error`} className="lv-field-error">
            {errors.description}
          </p>
        )}
      </div>
      <div className="lv-actions">
        <button type="submit" className="lv-btn lv-gold" disabled={submitting} aria-busy={submitting}>
          {submitting ? pendingLabel : submitLabel}
        </button>
        <button type="button" className="lv-btn lv-ghost" onClick={onCancel} disabled={submitting}>
          Huỷ
        </button>
      </div>
    </form>
  )
}

// Danh sách két của Chủ sở hữu: xem, tạo, sửa và đóng két.
// Header, footer, <main> do PublicLayout cấp; thanh điều hướng con do OwnerArea cấp
function VaultsPage() {
  const [vaults, setVaults] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [closingId, setClosingId] = useState(null)
  const [closingBusy, setClosingBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const selected = useMatch('/owner/vaults/:vaultId')
  // Tăng khi két được sửa hoặc đóng để khung chi tiết tải lại
  const [detailVersion, setDetailVersion] = useState(0)

  // Tải danh sách mỗi khi đổi trang hoặc cần tải lại. Danh sách cũ vẫn hiện trong lúc tải để không nhấp nháy
  useEffect(() => {
    let active = true
    ownerApi
      .listVaults({ page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return
        setVaults(result.items)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setVaults(null)
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [page, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const retry = () => {
    setLoadError('')
    setVaults(null)
    reload()
  }

  const clearMessages = () => {
    setNotice('')
    setActionError('')
  }

  const handleCreate = async (values) => {
    clearMessages()
    try {
      await ownerApi.createVault(values)
    } catch (error) {
      setActionError(ownerErrorMessage(error))
      return false
    }
    setCreating(false)
    setNotice(`Đã tạo két "${values.name}".`)
    setPage(1)
    reload()
    return true
  }

  const handleUpdate = (vault) => async (values) => {
    clearMessages()
    try {
      const updated = await ownerApi.updateVault(vault.vaultId, values)
      setVaults((current) => current.map((entry) => (entry.vaultId === vault.vaultId ? updated : entry)))
    } catch (error) {
      setActionError(ownerErrorMessage(error))
      return false
    }
    setEditingId(null)
    setDetailVersion((v) => v + 1)
    setNotice(`Đã lưu két "${values.name}".`)
    return true
  }

  const handleClose = async (vault) => {
    if (closingBusy) return
    clearMessages()
    setClosingBusy(true)
    try {
      await ownerApi.closeVault(vault.vaultId)
      setClosingId(null)
      setDetailVersion((v) => v + 1)
      setNotice(`Đã đóng két "${vault.name}".`)
      reload()
    } catch (error) {
      setActionError(ownerErrorMessage(error))
    } finally {
      setClosingBusy(false)
    }
  }

  const openCreate = () => {
    clearMessages()
    setEditingId(null)
    setClosingId(null)
    setCreating(true)
  }

  const openEdit = (vault) => {
    clearMessages()
    setCreating(false)
    setClosingId(null)
    setEditingId(vault.vaultId)
  }

  const openClose = (vault) => {
    clearMessages()
    setCreating(false)
    setEditingId(null)
    setClosingId(vault.vaultId)
  }

  return (
    <div className="lv-master">
    {!selected && vaults?.length > 0 && <Navigate replace to={`/owner/vaults/${vaults[0].vaultId}`} />}
    <section className="lv-owner-page" aria-labelledby="vaults-title">
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">Chủ sở hữu</p>
          <h1 id="vaults-title">Két số của bạn</h1>
        </div>
        {!creating && (
          <button type="button" className="lv-btn lv-gold" onClick={openCreate}>
            Tạo két mới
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

      {creating && (
        <VaultForm
          label="Tạo két mới"
          initial={{ name: '', description: '' }}
          submitLabel="Tạo két"
          pendingLabel="Đang tạo..."
          onSubmit={handleCreate}
          onCancel={() => setCreating(false)}
        />
      )}

      {loadError ? (
        <div className="lv-alert" role="alert">
          {loadError}{' '}
          <button type="button" className="lv-linkbtn" onClick={retry}>
            Thử lại
          </button>
        </div>
      ) : vaults === null ? (
        <p className="lv-loading" role="status">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải danh sách két...
        </p>
      ) : vaults.length === 0 && page === 1 ? (
        <p className="lv-empty">Bạn chưa có két nào. Hãy tạo két đầu tiên để bắt đầu lưu trữ tài sản số.</p>
      ) : (
        <>
          {vaults.length === 0 && <p className="lv-empty">Không có két trên trang này.</p>}
          <ul className="lv-vault-list" aria-label="Danh sách két">
            {vaults.map((vault) => {
              const isActive = vault.status === 'Active'
              return (
                <li key={vault.vaultId} className="lv-vault-item">
                  {editingId === vault.vaultId ? (
                    <VaultForm
                      label="Sửa két"
                      initial={{ name: vault.name, description: vault.description ?? '' }}
                      submitLabel="Lưu"
                      pendingLabel="Đang lưu..."
                      onSubmit={handleUpdate(vault)}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <>
                      <div className="lv-vault-main">
                        <h2>
                          <NavLink to={`/owner/vaults/${vault.vaultId}`}>{vault.name}</NavLink>
                        </h2>
                        {vault.description && <p>{vault.description}</p>}
                        <span className={`lv-badge${isActive ? ' lv-on' : ''}`}>
                          {STATUS_LABELS[vault.status] ?? vault.status}
                        </span>
                      </div>
                      {isActive && closingId !== vault.vaultId && (
                        <div className="lv-actions">
                          <button type="button" className="lv-btn lv-ghost" onClick={() => openEdit(vault)}>
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="lv-btn lv-ghost"
                            onClick={() => openClose(vault)}
                            aria-label={`Đóng két ${vault.name}`}
                          >
                            Đóng két
                          </button>
                        </div>
                      )}
                      {closingId === vault.vaultId && (
                        <div className="lv-confirm" role="group" aria-label="Xác nhận đóng két">
                          <p>Đóng két này? Sau khi đóng bạn không thể thêm hay sửa tài sản trong két.</p>
                          <div className="lv-actions">
                            <button
                              type="button"
                              className="lv-btn lv-gold"
                              onClick={() => handleClose(vault)}
                              disabled={closingBusy}
                            >
                              Xác nhận đóng
                            </button>
                            <button
                              type="button"
                              className="lv-btn lv-ghost"
                              onClick={() => setClosingId(null)}
                              disabled={closingBusy}
                            >
                              Không đóng
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="lv-pager">
            <button type="button" className="lv-btn lv-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Trang trước
            </button>
            <span aria-live="polite">Trang {page}</span>
            <button
              type="button"
              className="lv-btn lv-ghost"
              disabled={vaults.length < PAGE_SIZE}
              onClick={() => setPage((p) => p + 1)}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </section>
    <div className="lv-detail" key={detailVersion}>
      <Outlet context={{ embedded: true }} />
    </div>
    </div>
  )
}

export default VaultsPage
