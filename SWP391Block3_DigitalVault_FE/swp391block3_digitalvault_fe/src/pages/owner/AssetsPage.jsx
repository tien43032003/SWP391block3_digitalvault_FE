import { useEffect, useId, useState } from 'react'
import { Navigate, Outlet, useMatch } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import AssetForm from './AssetForm'
import AssetList from './AssetList'
import '../auth/auth.css'
import './owner.css'

const PAGE_SIZE = 20
const VAULT_PAGE_SIZE = 50

// Danh sách tài sản của Chủ sở hữu: lọc theo két, phân trang, thêm tài sản mới.
// Header, footer, <main> do PublicLayout cấp; thanh điều hướng con do OwnerArea cấp
function AssetsPage() {
  const filterId = useId()
  const selected = useMatch('/owner/assets/:assetId')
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
    <div className="lv-master">
    {!selected && assets?.length > 0 && <Navigate replace to={`/owner/assets/${assets[0].assetId}`} />}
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
          <AssetList assets={assets} />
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
    <div className="lv-detail">
      <Outlet context={{ onAssetChanged: reload }} />
    </div>
    </div>
  )
}

export default AssetsPage
