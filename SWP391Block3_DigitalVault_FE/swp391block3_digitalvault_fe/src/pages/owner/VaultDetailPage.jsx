import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { get, getOptional, post, put } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, Feedback, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'

import AssetFields from './AssetFields'
import { assetInput } from './assetInput'

function VaultAssets({ vault, path }) {
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const query = useApiData(path + '/assets', page)
  const action = useWorkspaceAction(() => {
    setPage(1)
    query.reload()
    setCreating(false)
  })

  return (
    <section className="lv-work-panel">
      <h2>Tài sản trong két</h2>
      <Feedback action={action} />
      {vault.status === 'Active' && (
        creating
          ? <ActionForm label="Thêm tài sản" busy={action.busy} onSubmit={(form) => action.run(
              () => post('/owner/assets', { vaultId: vault.vaultId, ...assetInput(form) }), 'Đã thêm tài sản.',
            )}>
              <AssetFields />
              <button className="lv-btn lv-ghost me-2" type="button" onClick={() => setCreating(false)}>Hủy</button>
            </ActionForm>
          : <button className="lv-btn lv-gold" type="button" onClick={() => setCreating(true)}>Thêm tài sản</button>
      )}
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? (
            <ul className="lv-work-list">
              {items.map((asset) => (
                <li key={asset.assetId}>
                  <span><Link className="lv-work-link" to={'/owner/vaults/' + vault.vaultId + '/assets/' + asset.assetId}>{asset.name}</Link><small>{asset.type}</small></span>
                  <Badge status={asset.status} />
                </li>
              ))}
            </ul>
          ) : <p className="lv-empty">Két này chưa có tài sản.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
        </>
      )}</DataState>
    </section>
  )
}

function VaultExecutor({ path, vaultId, active }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [choosing, setChoosing] = useState(false)
  const assigned = useWorkspaceData(useCallback(() => getOptional(path + '/executor'), [path]))
  const options = useWorkspaceData(useCallback(
    () => choosing ? get('/owner/executors', { vaultId, search, page, pageSize: 20 }) : Promise.resolve(null),
    [vaultId, search, page, choosing],
  ))
  const action = useWorkspaceAction(() => {
    assigned.reload()
    setChoosing(false)
  })

  return (
    <section className="lv-work-panel">
      <h2>Người thi hành</h2>
      <Feedback action={action} />
      <DataState query={assigned}>{(executor) => (
        <>
          {executor ? (
            <p>{executor.fullName} <Badge status={executor.status} /></p>
          ) : <p className="lv-empty">Chưa có người thi hành được phân công.</p>}
          {active && (
            <div className="lv-actions lv-work-actions">
              <button type="button" className="lv-btn lv-ghost" onClick={() => setChoosing(!choosing)} disabled={action.busy}>
                {choosing ? 'Đóng danh sách' : 'Chọn người thi hành'}
              </button>
              {executor && ['Active', 'AutoAssigned'].includes(executor.status) && <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                if (window.confirm('Thu hồi phân công người thi hành của két này?')) {
                  action.run(() => post(path + '/executor/revoke'), 'Đã thu hồi phân công.')
                }
              }}>Thu hồi phân công</button>}
            </div>
          )}
        </>
      )}</DataState>
      {active && choosing && (
        <>
          <div className="mt-3">
            <Field label="Tìm người thi hành theo tên" type="search" value={search} onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }} />
          </div>
          <DataState query={options}>{(result) => result && (
            <>
              {result.items.length ? <ul className="lv-work-list">
                {result.items.map((person) => <li key={person.userId}>
                  <span>{person.fullName}</span>
                  <button className="lv-btn lv-ghost" type="button" disabled={action.busy} onClick={() => action.run(
                    () => put(path + '/executor', { executorId: person.userId }), 'Đã lưu phân công.',
                  )}>Phân công {person.fullName}</button>
                </li>)}
              </ul> : <p className="lv-empty">Không tìm thấy người thi hành phù hợp.</p>}
              <Pager page={page} setPage={setPage} count={result.items.length} loading={options.loading} />
            </>
          )}</DataState>
        </>
      )}
    </section>
  )
}

function VaultContents({ vault, path }) {
  const navigate = useNavigate()
  const active = vault.status === 'Active'
  const action = useWorkspaceAction((request) => navigate('/owner/handovers/' + request.requestId))
  return (
    <>
      <Page kicker="Két số" title={vault.name} back={{ to: '/owner/vaults', label: 'Tất cả két' }} controls={<Badge status={vault.status} />}>
        {vault.description && <p>{vault.description}</p>}
        <div className="lv-work-grid">
          <VaultAssets vault={vault} path={path} />
          <div className="lv-work-stack">
            <VaultExecutor path={path} vaultId={vault.vaultId} active={active} />
            {active && <section className="lv-work-panel">
              <h2>Lập hồ sơ bàn giao</h2>
              <p>Mỗi tài sản đang hoạt động cần có giấy tờ đã ký và phân bổ đủ 100%.</p>
              <Feedback action={action} />
              <button className="lv-btn lv-gold" type="button" disabled={action.busy} onClick={() => action.run(() => post(path + '/handovers'))}>
                {action.busy ? 'Đang tạo…' : 'Tạo hồ sơ'}
              </button>
            </section>}
          </div>
        </div>
      </Page>
    </>
  )
}



export default function VaultDetailPage() {
  const { vaultId } = useParams()
  const path = '/owner/vaults/' + vaultId
  const query = useApiData(path)
  return (
    <DataState query={query}>{(vault) => <VaultContents key={vaultId} vault={vault} path={path} />}</DataState>
  )
}
