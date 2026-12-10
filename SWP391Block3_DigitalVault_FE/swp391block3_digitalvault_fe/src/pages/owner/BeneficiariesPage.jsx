import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { Badge, DataState, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { loadAllPages, PAGE_SIZE } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'
import { beneficiaryLabel, usesAllocation } from './beneficiaryModel'
import BeneficiarySection from './BeneficiarySection'

const loadAssets = () => loadAllPages(ownerApi.listAssets)

function BeneficiaryDirectory({ assets, onManage }) {
  const [page, setPage] = useState(1)
  const query = useWorkspaceData(useCallback(
    () => ownerApi.listBeneficiaries({ page, pageSize: PAGE_SIZE }),
    [page],
  ))
  const names = new Map(assets.map((asset) => [asset.assetId, asset.name]))

  return (
    <section className="lv-work-panel">
      <h2>Danh sách người thụ hưởng</h2>
      <DataState query={query}>{({ items }) => {
        const active = items.filter((row) => ['Active', 'Pending'].includes(row.status))
        const allocationMode = usesAllocation(items)
        return (
          <>
            {active.length === 0 ? (
              <p className="lv-empty">{page === 1 && items.length < PAGE_SIZE
                ? 'Chưa có người thụ hưởng nào. Chọn một tài sản để thêm người thụ hưởng.'
                : 'Không có người thụ hưởng đang hoạt động hoặc đang chờ trên trang này.'}</p>
            ) : (
              <ul className="lv-doc-list" aria-label="Danh sách người thụ hưởng">
                {active.map((row) => {
                  const assetName = names.get(row.assetId) ?? 'Tài sản #' + row.assetId
                  return (
                    <li key={row.assetId + ':' + row.beneficiaryId} className="lv-doc-item">
                      <div>
                        <b>{row.fullName}</b>
                        <Link className="lv-doc-type" to={'/owner/assets/' + row.assetId}>{assetName}</Link>
                      </div>
                      <div className="lv-actions lv-work-actions">
                        <span className="lv-badge lv-on">{beneficiaryLabel(row, allocationMode)}</span>
                        {row.status === 'Pending' && <Badge status={row.status} />}
                        <button type="button" className="lv-btn lv-ghost" aria-label={'Quản lý người thụ hưởng của ' + assetName}
                          disabled={query.loading} onClick={() => onManage(row.assetId)}>Quản lý danh sách</button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
          </>
        )
      }}</DataState>
    </section>
  )
}

function AssetBeneficiaryManager({ assetId, onBack }) {
  const query = useWorkspaceData(useCallback(() => ownerApi.getAsset(assetId), [assetId]))
  return (
    <section className="lv-work-panel">
      <DataState query={query}>{(asset) => (
        <>
          <div className="lv-actions lv-work-actions mb-3">
            <h2 className="mb-0">{asset.name}</h2>
            <Link className="lv-btn lv-ghost" to={'/owner/assets/' + assetId}>Xem tài sản</Link>
          </div>
          {asset.status !== 'Active' && <p>Tài sản này chỉ có thể xem danh sách người thụ hưởng.</p>}
          <BeneficiarySection assetId={assetId} editable={asset.status === 'Active'} />
        </>
      )}</DataState>
      <button type="button" className="lv-btn lv-ghost mt-3" onClick={onBack}>Tất cả người thụ hưởng</button>
    </section>
  )
}

export default function BeneficiariesPage() {
  const [params, setParams] = useSearchParams()
  const id = Number(params.get('asset'))
  const assetId = Number.isInteger(id) && id > 0 ? id : null
  const catalog = useWorkspaceData(loadAssets)

  function select(id) {
    const next = new URLSearchParams(params)
    if (id) next.set('asset', id)
    else next.delete('asset')
    setParams(next)
  }

  return (
    <Page kicker="Chủ sở hữu" title="Người thụ hưởng của bạn">
      <div className="lv-work-stack">
        <section className="lv-work-panel">
          <DataState query={catalog}>{(assets) => assets.length ? (
            <Field label="Chọn tài sản để quản lý" as="select" value={assetId ?? ''} onChange={(event) => select(event.target.value)}>
              <option value="">Tất cả người thụ hưởng</option>
              {assetId && !assets.some((asset) => asset.assetId === assetId) && <option value={assetId}>Tài sản #{assetId}</option>}
              {assets.map((asset) => <option key={asset.assetId} value={asset.assetId}>{asset.name}</option>)}
            </Field>
          ) : <p className="lv-empty">Chưa có tài sản. <Link className="lv-work-link" to="/owner/assets">Mở danh mục tài sản</Link></p>}</DataState>
        </section>
        {assetId ? (
          <AssetBeneficiaryManager key={assetId} assetId={assetId} onBack={() => select(null)} />
        ) : <BeneficiaryDirectory assets={catalog.data ?? []} onManage={select} />}
      </div>
    </Page>
  )
}
