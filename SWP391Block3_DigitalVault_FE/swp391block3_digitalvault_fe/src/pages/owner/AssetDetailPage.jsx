import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import AssetForm from './AssetForm'
import BeneficiarySection from './BeneficiarySection'
import { STATUS_LABELS } from './assetStatus'
import { ownerErrorMessage } from './ownerErrors'
import '../auth/auth.css'
import './owner.css'

// 409 khi sửa/thu hồi thường do két đang có hồ sơ bàn giao nên cần nói rõ hơn thông báo chung
const changeErrorMessage = (error) =>
  error?.status === 409
    ? 'Không thể thay đổi. Két có thể đang có hồ sơ bàn giao, hoặc dữ liệu vừa đổi ở nơi khác. Hãy tải lại rồi thử lại.'
    : ownerErrorMessage(error)

// Chi tiết một tài sản: thông tin chung (sửa, thu hồi) và danh sách tài liệu (chỉ xem).
// Trạng thái chữ ký do BE xác minh khi tải tài liệu lên
function AssetDetail({ assetId }) {
  // Có context nghĩa là đang nằm cạnh danh sách: tiêu đề hạ xuống h2 và báo danh sách tải lại khi đổi
  const outlet = useOutletContext()
  const Title = outlet ? 'h2' : 'h1'
  const [asset, setAsset] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [mode, setMode] = useState('view') // view | edit | revoke
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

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
      // BE trả tài liệu thiếu trạng thái chữ ký nên giữ danh sách tài liệu đang có
      setAsset((current) => ({ ...updated, documents: current.documents }))
      outlet?.onAssetChanged()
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
      outlet?.onAssetChanged()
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

  const documents = asset.documents ?? []

  return (
    <section className="lv-owner-page" aria-labelledby="asset-title">
      {backLink}
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">{asset.type}</p>
          <Title id="asset-title">{asset.name}</Title>
        </div>
        <span className={`lv-badge${asset.status === 'Active' ? ' lv-on' : ''}`}>
          {STATUS_LABELS[asset.status] ?? asset.status}
        </span>
      </div>
      {asset.description && <p className="lv-asset-desc">{asset.description}</p>}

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

      {asset.status === 'Active' && mode === 'view' && (
        <div className="lv-actions lv-asset-actions">
          <button type="button" className="lv-btn lv-ghost" onClick={() => openMode('edit')}>
            Sửa
          </button>
          <button type="button" className="lv-btn lv-ghost" onClick={() => openMode('revoke')}>
            Thu hồi tài sản
          </button>
        </div>
      )}
      {mode === 'edit' && (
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

      <BeneficiarySection assetId={asset.assetId} editable={asset.status === 'Active'} />

      <h2 className="lv-section-title">Tài liệu</h2>
      {documents.length === 0 ? (
        <p className="lv-empty">Tài sản này chưa có tài liệu nào.</p>
      ) : (
        <ul className="lv-doc-list" aria-label="Tài liệu">
          {documents.map((doc) => (
            <li key={doc.documentId} className="lv-doc-item">
              <div>
                <b>{doc.fileName}</b>
                <span className="lv-doc-type">{doc.fileType}</span>
              </div>
              <div className="lv-doc-tags">
                {doc.isEncrypted && <span className="lv-badge lv-on">Đã mã hoá</span>}
                <span className={`lv-badge${doc.signatureValid ? ' lv-on' : ''}`}>
                  {doc.signatureValid ? 'Chữ ký hợp lệ' : 'Chữ ký không hợp lệ'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// key theo mã tài sản để đổi tài sản là làm mới toàn bộ trạng thái
function AssetDetailPage() {
  const { assetId } = useParams()
  return <AssetDetail key={assetId} assetId={assetId} />
}

export default AssetDetailPage
