import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Briefcase, FileCheck, FileText, Paperclip, Plus, Search, ShieldCheck, UserCheck, Users } from 'lucide-react'
import * as ownerApi from '../../api/ownerApi'
import { getOptional } from '../../api/workspaceApi'
import { DataState } from '../../components/workspace/WorkspaceUi'
import { statusLabel } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'
import AssetForm from './AssetForm'
import { createAssetWithFiles } from './createAssetWithFiles'
import OwnerModal from './OwnerModal'
import VaultForm from './VaultForm'
import { assetCode, buildStats, filterAssets, pad2, typeTabs } from './catalog'
import { relationshipLabel } from './relationships'
import { ownerErrorMessage } from './ownerErrors'
import { useVaults } from './useVaults'
import { typeLabel, useAssetTypes } from './assetTypes'
import '../auth/auth.css'
import './owner.css'
import './catalog.css'

const FETCH_SIZE = 100
const PAGE_SIZE = 4

// Lấy hết tài sản của két (tìm kiếm và thống kê làm ở FE) kèm người thụ hưởng còn hiệu lực của từng tài sản
async function loadAssets(vaultId) {
  const assets = []
  for (let page = 1; ; page += 1) {
    const result = await ownerApi.listAssets({ vaultId, page, pageSize: FETCH_SIZE })
    assets.push(...result.items)
    if (result.items.length < FETCH_SIZE) break
  }
  return Promise.all(
    assets.map(async (asset) => {
      const allocations = await ownerApi.listAllocations(asset.assetId)
      return { ...asset, beneficiaries: allocations.items.filter((person) => person.status !== 'Revoked') }
    }),
  )
}

function StatCard({ label, icon: Icon, children }) {
  return (
    <div role="group" aria-label={label} className="lv-stat">
      <div>
        <p className="lv-stat-label">{label}</p>
        {children}
      </div>
      <span className="lv-stat-icon">
        <Icon size={18} aria-hidden="true" />
      </span>
    </div>
  )
}

function Stats({ vaultId, assets }) {
  const executor = useWorkspaceData(useCallback(() => getOptional(`/owner/vaults/${vaultId}/executor`), [vaultId]))
  const stats = buildStats(assets)
  return (
    <div className="lv-stats">
      <StatCard label="Tổng tài sản số" icon={Briefcase}>
        <p className="lv-stat-value">
          {pad2(stats.total)} <small>mục</small>
        </p>
        <p className="lv-stat-note">
          {stats.encryptedPercent === null ? 'Chưa có giấy tờ nào' : `${stats.encryptedPercent}% giấy tờ đã mã hoá`}
        </p>
      </StatCard>
      <StatCard label="Người thụ hưởng" icon={Users}>
        <p className="lv-stat-value">
          {pad2(stats.beneficiaries)} <small>người</small>
        </p>
        <p className="lv-stat-note">Đã chỉ định trên các tài sản</p>
      </StatCard>
      <StatCard label="Giấy tờ đính kèm" icon={FileCheck}>
        <p className="lv-stat-value">
          {`${pad2(stats.documented)}/${pad2(stats.total)}`} <small>tài sản</small>
        </p>
        <p className="lv-stat-note">
          {stats.documented === stats.total ? 'Mọi tài sản đều có giấy tờ' : `${stats.total - stats.documented} tài sản chưa có giấy tờ`}
        </p>
      </StatCard>
      <StatCard label="Digital Executor" icon={UserCheck}>
        {executor.data ? (
          <>
            <p className="lv-stat-name">{executor.data.fullName}</p>
            <p className="lv-stat-note">{statusLabel(executor.data.status)}</p>
          </>
        ) : executor.loading ? (
          <p className="lv-stat-note">Đang tải...</p>
        ) : (
          <>
            <p className="lv-stat-name">Chưa gán</p>
            <p className="lv-stat-note">
              <Link to={`/owner/executor?vault=${vaultId}`}>Gán người thi hành</Link>
            </p>
          </>
        )}
      </StatCard>
    </div>
  )
}

function AssetCard({ asset, onEdit }) {
  const types = useAssetTypes()
  const id = `asset-card-${asset.assetId}`
  const [first] = asset.documents ?? []
  const extra = (asset.documents?.length ?? 0) - 1
  return (
    <article className="lv-asset-card" aria-labelledby={id}>
      <span className="lv-stat-icon">
        <FileText size={18} aria-hidden="true" />
      </span>
      <div className="lv-asset-body">
        <p className="lv-tags">
          <span>{assetCode(asset)}</span>
          <span>{typeLabel(types, asset.type)}</span>
          <span>{first ? `Đã đính kèm ${asset.documents.length} file` : 'Chưa có giấy tờ'}</span>
          {asset.status !== 'Active' && <span>{statusLabel(asset.status)}</span>}
        </p>
        <h3 id={id}>{asset.name}</h3>
        {asset.description && <p>{asset.description}</p>}
        <p>
          Người thụ hưởng:{' '}
          <b>
            {asset.beneficiaries.length
              ? asset.beneficiaries.map((person) => `${person.fullName} (${relationshipLabel(person.relationship)})`).join(', ')
              : 'Chưa phân quyền'}
          </b>
        </p>
        <p>
          <Paperclip size={12} aria-hidden="true" />{' '}
          {first ? `File đính kèm: ${first.fileName}${extra > 0 ? ` (+${extra})` : ''}` : 'Chưa có giấy tờ đính kèm'}
        </p>
      </div>
      <div className="lv-asset-buttons">
        <Link className="lv-chip" to={`/owner/assets/${asset.assetId}`}>
          Xem chi tiết
        </Link>
        {asset.status === 'Active' && (
          <button type="button" className="lv-chip" onClick={() => onEdit(asset)}>
            Chỉnh sửa
          </button>
        )}
      </div>
    </article>
  )
}

function AssetPanel({ assets, canChange, onAdd, onEdit }) {
  const types = useAssetTypes()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const found = filterAssets(assets, query, type)
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const current = Math.min(page, pages)

  if (assets.length === 0) {
    return (
      <div className="lv-catalog-empty">
        <p>Kho này chưa có tài sản nào.</p>
        <button type="button" className="lv-btn lv-gold" onClick={onAdd} disabled={!canChange}>
          Thêm tài sản đầu tiên
        </button>
      </div>
    )
  }

  return (
    <>
      <label className="lv-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          aria-label="Tìm kiếm tài sản"
          placeholder="Tìm theo tên, mô tả, người thụ hưởng..."
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
        />
      </label>
      <div className="lv-tabs">
        {typeTabs(assets).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === type}
            onClick={() => {
              setType(key)
              setPage(1)
            }}
          >
            {`${key ? typeLabel(types, key) : label} (${count})`}
          </button>
        ))}
      </div>
      {found.length === 0 && <p className="lv-catalog-empty">Không tìm thấy tài sản phù hợp.</p>}
      {found.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((asset) => (
        <AssetCard key={asset.assetId} asset={asset} onEdit={onEdit} />
      ))}
      {pages > 1 && (
        <div className="lv-pager">
          <button type="button" className="lv-chip" disabled={current === 1} onClick={() => setPage(current - 1)}>
            Trang trước
          </button>
          <span aria-live="polite">
            Trang {current}/{pages}
          </span>
          <button type="button" className="lv-chip" disabled={current === pages} onClick={() => setPage(current + 1)}>
            Trang sau
          </button>
        </div>
      )}
    </>
  )
}

// Nội dung của một két: thống kê và danh sách tài sản
function VaultCatalog({ vaultId, canChange, onAdd, onEdit }) {
  const assets = useWorkspaceData(useCallback(() => loadAssets(vaultId), [vaultId]))
  return (
    <DataState query={assets}>
      {(items) => (
        <>
          <Stats vaultId={vaultId} assets={items} />
          <section className="lv-panel" aria-labelledby="catalog-title">
            <h2 id="catalog-title">Danh mục tài sản số trong kho</h2>
            <AssetPanel assets={items} canChange={canChange} onAdd={onAdd} onEdit={onEdit} />
          </section>
        </>
      )}
    </DataState>
  )
}

// Trang chính của Chủ sở hữu theo bố cục bản gốc: banner kho, thống kê, danh mục tài sản
function AssetCatalogPage() {
  const { query, vaults, selected, select } = useVaults()
  const [modal, setModal] = useState(null) // { kind, asset? }
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)

  const open = (kind, asset) => {
    setError('')
    setNotice('')
    setModal({ kind, asset })
  }
  const close = () => setModal(null)

  // Chạy một lệnh ghi: thành công thì đóng hộp thoại và tải lại, lỗi thì báo ngay trong hộp thoại
  const run = async (action, message, after) => {
    setError('')
    try {
      const result = await action()
      close()
      setNotice(message)
      after?.(result)
      return true
    } catch (failure) {
      setError(ownerErrorMessage(failure))
      return false
    }
  }
  const reloadAssets = () => setVersion((value) => value + 1)

  const createVault = (values) =>
    run(() => ownerApi.createVault(values), `Đã tạo két "${values.name}".`, (vault) => {
      select(vault.vaultId)
      query.reload()
    })
  const updateVault = (values) =>
    run(() => ownerApi.updateVault(selected.vaultId, values), `Đã lưu két "${values.name}".`, query.reload)
  const closeVault = async () => {
    if (busy) return
    setBusy(true)
    await run(() => ownerApi.closeVault(selected.vaultId), `Đã đóng két "${selected.name}".`, query.reload)
    setBusy(false)
  }
  const createAsset = (values, files) =>
    run(() => createAssetWithFiles(values, files), `Đã thêm tài sản "${values.name}".`, ({ failed }) => {
      if (failed.length) setNotice(`Đã thêm tài sản "${values.name}" nhưng chưa tải được: ${failed.join(', ')}. Hãy tải lại ở trang chi tiết.`)
      reloadAssets()
    })
  const updateAsset = ({ name, type, description }) =>
    run(() => ownerApi.updateAsset(modal.asset.assetId, { name, type, description }), 'Đã lưu tài sản.', reloadAssets)

  const isActive = selected?.status === 'Active'

  return (
    <div className="lv-catalog">
      <DataState query={query}>
        {() =>
          !selected ? (
            <section className="lv-panel lv-catalog-empty">
              <h1>Bạn chưa có kho lưu trữ nào</h1>
              <button type="button" className="lv-btn lv-gold" onClick={() => open('createVault')}>
                Tạo kho đầu tiên
              </button>
            </section>
          ) : (
            <>
              {notice && (
                <p className="lv-notice" role="status">
                  {notice}
                </p>
              )}
              <section className="lv-panel lv-banner" aria-label="Thông tin kho">
                <div className="lv-banner-info">
                  <span className="lv-banner-icon">
                    <ShieldCheck size={22} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="lv-tags">
                      <span>{isActive ? 'KHO DI SẢN ĐANG ĐƯỢC BẢO VỆ' : 'KHO ĐÃ ĐÓNG'}</span>
                      <small>VAULT #{selected.vaultId}</small>
                    </p>
                    <h1>{selected.name}</h1>
                    <p>
                      Trạng thái kho: <b>{statusLabel(selected.status)}</b>
                      {selected.description ? ` · ${selected.description}` : ''}
                    </p>
                  </div>
                </div>
                <div className="lv-banner-actions">
                  {vaults.length > 1 && (
                    <select aria-label="Chọn kho" value={selected.vaultId} onChange={(event) => select(event.target.value)}>
                      {vaults.map((vault) => (
                        <option key={vault.vaultId} value={vault.vaultId}>
                          {vault.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button type="button" className="lv-textbtn" onClick={() => open('createVault')}>
                    Tạo kho mới
                  </button>
                  <button type="button" className="lv-textbtn" onClick={() => open('editVault')} disabled={!isActive}>
                    Sửa kho
                  </button>
                  <button type="button" className="lv-textbtn" onClick={() => open('closeVault')} disabled={!isActive}>
                    Đóng kho
                  </button>
                  <Link className="lv-chip" to="/owner/proof-of-life">
                    <Activity size={14} aria-hidden="true" /> Điểm danh ngay
                  </Link>
                  <button type="button" className="lv-btn lv-gold" onClick={() => open('addAsset')} disabled={!isActive}>
                    <Plus size={16} aria-hidden="true" /> Thêm tài sản mới
                  </button>
                </div>
              </section>

              <VaultCatalog
                key={`${selected.vaultId}-${version}`}
                vaultId={selected.vaultId}
                canChange={isActive}
                onAdd={() => open('addAsset')}
                onEdit={(asset) => open('editAsset', asset)}
              />
            </>
          )
        }
      </DataState>

      {modal?.kind === 'createVault' && (
        <OwnerModal title="Tạo kho mới" error={error} onClose={close}>
          <VaultForm label="Tạo két" submitLabel="Tạo két" onSubmit={createVault} onCancel={close} />
        </OwnerModal>
      )}
      {modal?.kind === 'editVault' && (
        <OwnerModal title="Sửa kho" error={error} onClose={close}>
          <VaultForm label="Sửa két" initial={{ name: selected.name, description: selected.description ?? '' }} submitLabel="Lưu" onSubmit={updateVault} onCancel={close} />
        </OwnerModal>
      )}
      {modal?.kind === 'closeVault' && (
        <OwnerModal title="Đóng kho" error={error} onClose={close}>
          <p>Đóng két “{selected.name}”? Sau khi đóng bạn không thể thêm hay sửa tài sản trong két.</p>
          <div className="lv-actions">
            <button type="button" className="lv-btn lv-gold" onClick={closeVault} disabled={busy}>
              Xác nhận đóng
            </button>
            <button type="button" className="lv-btn lv-ghost" onClick={close} disabled={busy}>
              Không đóng
            </button>
          </div>
        </OwnerModal>
      )}
      {modal?.kind === 'addAsset' && (
        <OwnerModal title="Thêm tài sản" error={error} size="lg" onClose={close}>
          <AssetForm withAttachments initial={{ vaultId: selected.vaultId }} onSubmit={createAsset} onCancel={close} />
        </OwnerModal>
      )}
      {modal?.kind === 'editAsset' && (
        <OwnerModal title="Sửa tài sản" error={error} onClose={close}>
          <AssetForm
            label="Sửa tài sản"
            submitLabel="Lưu"
            initial={{ ...modal.asset, vaultId: selected.vaultId, description: modal.asset.description ?? '' }}
            onSubmit={updateAsset}
            onCancel={close}
          />
        </OwnerModal>
      )}
    </div>
  )
}

export default AssetCatalogPage
