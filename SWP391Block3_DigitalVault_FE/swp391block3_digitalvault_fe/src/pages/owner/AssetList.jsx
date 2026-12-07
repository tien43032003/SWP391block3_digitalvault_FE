import { NavLink } from 'react-router-dom'
import { STATUS_LABELS } from './assetStatus'

// Danh sách thẻ tài sản, tên là liên kết sang trang chi tiết
function AssetList({ assets }) {
  return (
    <ul className="lv-vault-list" aria-label="Danh sách tài sản">
      {assets.map((asset) => (
        <li key={asset.assetId} className="lv-vault-item">
          <div className="lv-vault-main">
            <h2>
              <NavLink to={`/owner/assets/${asset.assetId}`}>{asset.name}</NavLink>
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
  )
}

export default AssetList
