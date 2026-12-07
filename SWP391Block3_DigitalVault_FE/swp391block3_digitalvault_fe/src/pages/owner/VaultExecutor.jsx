import { useCallback, useState } from 'react'
import { get, getOptional, post, put } from '../../api/workspaceApi'
import { Badge, DataState, Feedback, Field, Pager } from '../../components/workspace/WorkspaceUi'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'

// Người thi hành của một két: xem, chọn, thu hồi phân công
export default function VaultExecutor({ path, vaultId, active }) {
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
