import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { post } from '../../api/workspaceApi'
import { Badge, DataState, Feedback, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

export default function ExecutorAssignmentsPage() {
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const query = useApiData('/executor/assignments', page)
  const action = useWorkspaceAction((request) => navigate('/executor/handovers/' + request.requestId))
  return (
    <Page title="Két được phân công" kicker="Người thi hành">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{({ items }) => (
          <>
            {items.length ? <ul className="lv-work-list">
              {items.map((item) => <li key={item.vaultId}>
                <span>{item.vaultName || 'Két #' + item.vaultId}<small>{item.owner?.fullName}</small></span>
                <Badge status={item.status} />
                <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                  if (window.confirm('Mở hồ sơ bàn giao cho két được phân công này?')) {
                    action.run(() => post('/executor/assignments/' + item.vaultId + '/handovers'))
                  }
                }}>Mở hồ sơ</button>
              </li>)}
            </ul> : <p className="lv-empty">Chưa có két được phân công.</p>}
            <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
