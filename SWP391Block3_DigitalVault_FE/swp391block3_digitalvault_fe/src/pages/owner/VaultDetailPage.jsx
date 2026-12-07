import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import AssetForm from './AssetForm'
import AssetList from './AssetList'
import VaultExecutor from './VaultExecutor'
import VaultHandover from './VaultHandover'
import { STATUS_LABELS } from './assetStatus'
import { ownerErrorMessage } from './ownerErrors'
import '../auth/auth.css'
import './owner.css'

const PAGE_SIZE = 20

// Chi tiết một két: thông tin két và các tài sản nằm trong két; két đang hoạt động thì thêm được tài sản
function VaultDetail({ vaultId }) {
  const Title = useOutletContext() ? 'h2' : 'h1'
  const [vault, setVault] = useState(null)
  const [assets, setAssets] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([ownerApi.getVault(vaultId), ownerApi.listAssets({ vaultId, page, pageSize: PAGE_SIZE })])
      .then(([vaultResult, assetPage]) => {
        if (!active) return
        setVault(vaultResult)
        setAssets(assetPage.items)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setVault(null)
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [vaultId, page, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const retry = () => {
    setLoadError('')
    reload()
  }

  const openCreate = () => {
    setNotice('')
    setActionError('')
    setCreating(true)
  }

  const handleCreate = async (values) => {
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

  const backLink = (
    <Link className="lv-backlink" to="/owner/vaults">
      ← Quay lại danh sách két
    </Link>
  )

  if (loadError) {
    return (
      <section className="lv-owner-page">
        {backLink}
        <div className="lv-alert" role="alert">
          {loadError}{' '}
          <button type="button" className="lv-linkbtn" onClick={retry}>
            Thử lại
          </button>
        </div>
      </section>
    )
  }

  if (vault === null) {
    return (
      <section className="lv-owner-page">
        <p className="lv-loading" role="status">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải két...
        </p>
      </section>
    )
  }

  const isActive = vault.status === 'Active'

  return (
    <section className="lv-owner-page" aria-labelledby="vault-title">
      {backLink}
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">Két số</p>
          <Title id="vault-title">{vault.name}</Title>
        </div>
        <span className={`lv-badge${isActive ? ' lv-on' : ''}`}>{STATUS_LABELS[vault.status] ?? vault.status}</span>
      </div>
      {vault.description && <p className="lv-asset-desc">{vault.description}</p>}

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

      {isActive && !creating && (
        <div className="lv-actions lv-asset-actions">
          <button type="button" className="lv-btn lv-gold" onClick={openCreate}>
            Thêm tài sản
          </button>
        </div>
      )}
      {creating && <AssetForm initial={{ vaultId }} onSubmit={handleCreate} onCancel={() => setCreating(false)} />}

      <div className="lv-work-grid lv-vault-extra">
        <VaultExecutor path={'/owner/vaults/' + vaultId} vaultId={vaultId} active={isActive} />
        {isActive && <VaultHandover vaultId={vaultId} />}
      </div>

      <h2 className="lv-section-title">Tài sản trong két</h2>
      {assets.length === 0 && page === 1 ? (
        <p className="lv-empty">Két này chưa có tài sản nào.</p>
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
  )
}

// key theo mã két để đổi két là làm mới toàn bộ trạng thái
function VaultDetailPage() {
  const vaultId = Number(useParams().vaultId)
  return <VaultDetail key={vaultId} vaultId={vaultId} />
}

export default VaultDetailPage
