import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { get } from '../../api/workspaceApi'
import { Badge, DataState, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, PAGE_SIZE, statusLabel } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'

const REVIEW_STATUSES = ['Pending_Legal', 'Approved', 'Additional_Info', 'Rejected', 'In_Progress', 'Completed']
const ALL_STATUSES = ['Pending_Executor', 'Draft', ...REVIEW_STATUSES, 'Declined', 'Cancelled']

export default function HandoverListPage({ title, kicker, path, detailBase, filter = false, legalOnly = false }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const query = useWorkspaceData(useCallback(
    () => get(path, { page, pageSize: PAGE_SIZE, status: filter && status ? status : undefined }),
    [path, page, filter, status],
  ))

  return (
    <Page title={title} kicker={kicker}>
      <div className="lv-work-panel">
        {filter && <Field label="Trạng thái hồ sơ" as="select" value={status} onChange={(event) => {
          setStatus(event.target.value)
          setPage(1)
        }}>
          <option value="">Tất cả</option>
          {(legalOnly ? REVIEW_STATUSES : ALL_STATUSES).map((value) => (
            <option key={value} value={value}>{statusLabel(value)}</option>
          ))}
        </Field>}
        <DataState query={query}>{({ items, totalCount }) => (
          <>
            {items.length ? <ul className="lv-work-list">
              {items.map((request) => {
                const title = request.vaultName || 'Hồ sơ #' + request.requestId
                const canOpen = detailBase && request.isAssignedToMe !== false
                return (
                  <li key={request.requestId}>
                    <span>
                      {canOpen ? <Link className="lv-work-link" to={detailBase + '/' + request.requestId}>{title}</Link> : <strong>{title}</strong>}
                      <small>Hồ sơ #{request.requestId} · {formatDate(request.initiatedAt)}</small>
                      {request.ownerName || request.owner?.fullName ? <small>Chủ sở hữu: {request.ownerName || request.owner.fullName}</small> : null}
                    </span>
                    <Badge status={request.status} />
                  </li>
                )
              })}
            </ul> : <p className="lv-empty">Không có hồ sơ trên trang này.</p>}
            <Pager page={page} setPage={setPage} count={items.length} total={totalCount} loading={query.loading} />
          </>
        )}</DataState>
      </div>
    </Page>
  )
}
