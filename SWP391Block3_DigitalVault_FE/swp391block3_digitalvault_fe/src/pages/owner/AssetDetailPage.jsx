import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FileText, Pencil } from 'lucide-react'
import * as ownerApi from '../../api/ownerApi'
import OwnerModal from './OwnerModal'
import { assetCode } from './catalog'
import AssetDocuments from './AssetDocuments'
import AssetForm from './AssetForm'
import BeneficiarySection from './BeneficiarySection'
import { STATUS_LABELS } from './assetStatus'
import { ownerErrorMessage, vietnameseDetail } from './ownerErrors'
import { typeLabel, useAssetTypes } from './assetTypes'
import '../auth/auth.css'
import './owner.css'
import './catalog.css'

// 409 khi sửa/thu hồi thường do két đang có hồ sơ bàn giao nên cần nói rõ hơn thông báo chung
const changeErrorMessage = (error) =>
  error?.status === 409 && !vietnameseDetail(error)
    ? 'Không thể thay đổi. Két có thể đang có hồ sơ bàn giao, hoặc dữ liệu vừa đổi ở nơi khác. Hãy tải lại rồi thử lại.'
    : ownerErrorMessage(error)

// Chi tiết một tài sản: thông tin chung (sửa, thu hồi), người thụ hưởng và giấy tờ.
function AssetDetail({ assetId }) {
  const types = useAssetTypes()
  const [asset, setAsset] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [mode, setMode] = useState('view') // view | edit | revoke
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  // Đổi phân bổ thì làm mới phần giấy tờ vì ô chọn người nhận phụ thuộc vào nó
  const [allocationsVersion, setAllocationsVersion] = useState(0)

  useEffect(() => {
    let active = true
    ownerApi
      .getAsset(assetId)
      .then((result) => {
        if (!active) return
        setAsset(result)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setAsset(null)
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [assetId, reloadKey])

  const retry = () => {
    setLoadError('')
    setAsset(null)
    setReloadKey((key) => key + 1)
  }

  const openMode = (next) => {
    setNotice('')
    setActionError('')
    setMode(next)
  }

  const handleUpdate = async ({ name, type, description }) => {
    setActionError('')
    try {
      const updated = await ownerApi.updateAsset(asset.assetId, { name, type, description })
      setAsset(updated)
    } catch (error) {
      setActionError(changeErrorMessage(error))
      return false
    }
    setMode('view')
    setNotice('Đã lưu tài sản.')
    return true
  }

  const handleRevoke = async () => {
    if (busy) return
    setActionError('')
    setBusy(true)
    try {
      await ownerApi.revokeAsset(asset.assetId)
      setAsset((current) => ({ ...current, status: 'Revoked' }))
      setNotice('Đã thu hồi tài sản.')
    } catch (error) {
      setActionError(changeErrorMessage(error))
    }
    setMode('view')
    setBusy(false)
  }

  const backLink = (
    <Link className="lv-backlink" to="/owner/assets">
      ← Quay lại danh sách tài sản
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

  if (asset === null) {
    return (
      <section className="lv-owner-page">
        <p className="lv-loading" role="status">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải tài sản...
        </p>
      </section>
    )
  }

  const active = asset.status === 'Active'

  return (
    <section className="lv-owner-page lv-catalog" aria-labelledby="asset-title">
      {backLink}

      {notice && (
        <p className="lv-notice" role="status">
          {notice}
        </p>
      )}
      {actionError && mode !== 'edit' && (
        <div className="lv-alert" role="alert">
          {actionError}
        </div>
      )}

      <section className="lv-panel lv-banner" aria-label="Thông tin tài sản">
        <div className="lv-banner-info">
          <span className="lv-banner-icon">
            <FileText size={22} aria-hidden="true" />
          </span>
          <div>
            <p className="lv-tags">
              <span>{assetCode(asset)}</span>
              <span>{typeLabel(types, asset.type)}</span>
              <span>{STATUS_LABELS[asset.status] ?? asset.status}</span>
              <small>{`${asset.documents?.length ?? 0} giấy tờ`}</small>
            </p>
            <h1 id="asset-title">{asset.name}</h1>
            {asset.description && <p>{asset.description}</p>}
          </div>
        </div>
        {active && mode !== 'revoke' && (
          <div className="lv-banner-actions">
            <button type="button" className="lv-chip" onClick={() => openMode('edit')}>
              <Pencil size={14} aria-hidden="true" /> Sửa
            </button>
            <button type="button" className="lv-textbtn" onClick={() => openMode('revoke')}>
              Thu hồi tài sản
            </button>
          </div>
        )}
      </section>

      {mode === 'edit' && (
        <OwnerModal title="Sửa tài sản" error={actionError} onClose={() => openMode('view')}>
          <AssetForm
            label="Sửa tài sản"
            submitLabel="Lưu"
            initial={{
              vaultId: 'current',
              name: asset.name,
              type: asset.type,
              description: asset.description ?? '',
            }}
            onSubmit={handleUpdate}
            onCancel={() => openMode('view')}
          />
        </OwnerModal>
      )}
      {mode === 'revoke' && (
        <div className="lv-confirm lv-asset-actions" role="group" aria-label="Xác nhận thu hồi">
          <p>Thu hồi tài sản này? Sau khi thu hồi bạn không thể sửa hay gán người thụ hưởng cho nó.</p>
          <div className="lv-actions">
            <button type="button" className="lv-btn lv-gold" onClick={handleRevoke} disabled={busy}>
              Xác nhận thu hồi
            </button>
            <button type="button" className="lv-btn lv-ghost" onClick={() => openMode('view')} disabled={busy}>
              Không thu hồi
            </button>
          </div>
        </div>
      )}

      <div className="lv-detail-grid">
        <div className="lv-panel">
      <BeneficiarySection
        assetId={asset.assetId}
        editable={asset.status === 'Active'}
        onChanged={() => setAllocationsVersion((value) => value + 1)}
      />
        </div>

      <AssetDocuments
        key={allocationsVersion}
        path={'/owner/assets/' + asset.assetId}
        editable={asset.status === 'Active'}
      />
      </div>
    </section>
  )
}

// key theo mã tài sản để đổi tài sản là làm mới toàn bộ trạng thái
function AssetDetailPage() {
  const { assetId } = useParams()
  return <AssetDetail key={assetId} assetId={assetId} />
}

export default AssetDetailPage
