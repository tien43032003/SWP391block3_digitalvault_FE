import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { ownerErrorMessage } from './ownerErrors'
import { relationshipLabel } from './relationships'
import '../auth/auth.css'
import './owner.css'

const PAGE_SIZE = 20

// Tổng hợp người thụ hưởng trên mọi tài sản (chỉ xem; gán và sửa ở trang chi tiết tài sản)
function BeneficiariesPage() {
  const [rows, setRows] = useState(null)
  const [assetNames, setAssetNames] = useState({})
  const [fetched, setFetched] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  // Tên tài sản chỉ để hiển thị; không tải được thì dùng mã tài sản
  useEffect(() => {
    let active = true
    ownerApi
      .listAssets({ page: 1, pageSize: 100 })
      .then((result) => {
        if (active) setAssetNames(Object.fromEntries(result.items.map((a) => [a.assetId, a.name])))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    ownerApi
      .listBeneficiaries({ page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return
        setRows(result.items.filter((row) => row.status === 'Active'))
        setFetched(result.items.length)
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setRows(null)
        setLoadError(ownerErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [page, reloadKey])

  const retry = () => {
    setLoadError('')
    setReloadKey((key) => key + 1)
  }

  return (
    <section className="lv-owner-page" aria-labelledby="beneficiaries-title">
      <div className="lv-page-head">
        <div>
          <p className="lv-kicker">Chủ sở hữu</p>
          <h1 id="beneficiaries-title">Người thụ hưởng của bạn</h1>
        </div>
      </div>

      {loadError ? (
        <div className="lv-alert" role="alert">
          {loadError}{' '}
          <button type="button" className="lv-linkbtn" onClick={retry}>
            Thử lại
          </button>
        </div>
      ) : rows === null ? (
        <p className="lv-loading" role="status">
          <span className="lv-spinner" aria-hidden="true" /> Đang tải người thụ hưởng...
        </p>
      ) : (
        <>
          {rows.length === 0 ? (
            <p className="lv-empty">Chưa có người thụ hưởng nào. Mở một tài sản để gán người thụ hưởng.</p>
          ) : (
            <ul className="lv-doc-list" aria-label="Danh sách người thụ hưởng">
              {rows.map((row) => (
                <li key={`${row.assetId}-${row.beneficiaryId}`} className="lv-doc-item">
                  <div>
                    <b>{row.fullName}</b>
                    <Link className="lv-doc-type" to={`/owner/assets/${row.assetId}`}>
                      {assetNames[row.assetId] ?? `Tài sản #${row.assetId}`}
                    </Link>
                  </div>
                  <span className="lv-badge lv-on">{relationshipLabel(row.relationship)}</span>
                </li>
              ))}
            </ul>
          )}
          {(page > 1 || fetched === PAGE_SIZE) && (
            <div className="lv-pager">
              <button type="button" className="lv-btn lv-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Trang trước
              </button>
              <span aria-live="polite">Trang {page}</span>
              <button
                type="button"
                className="lv-btn lv-ghost"
                disabled={fetched < PAGE_SIZE}
                onClick={() => setPage((p) => p + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default BeneficiariesPage
