import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import '../auth/auth.css'
import './owner.css'

const STATUS_LABELS = { Active: 'Đang hoạt động', Closed: 'Đã đóng' }

// Chi tiết một tài sản: thông tin chung và danh sách tài liệu (chỉ xem).
// Trạng thái chữ ký do BE xác minh khi tải tài liệu lên
function AssetDetailPage() {
  const { assetId } = useParams()
  const [asset, setAsset] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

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
          <h1 id="asset-title">{asset.name}</h1>
        </div>
        <span className={`lv-badge${asset.status === 'Active' ? ' lv-on' : ''}`}>
          {STATUS_LABELS[asset.status] ?? asset.status}
        </span>
      </div>
      {asset.description && <p className="lv-asset-desc">{asset.description}</p>}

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

export default AssetDetailPage
