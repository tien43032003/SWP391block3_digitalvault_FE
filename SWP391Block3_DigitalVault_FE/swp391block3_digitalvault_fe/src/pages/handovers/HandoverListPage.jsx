import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { get } from '../../api/workspaceApi'
import { Badge, DataState, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, PAGE_SIZE, statusLabel } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'

const REVIEW_STATUSES = ['Pending_Legal', 'Approved', 'Additional_Info', 'Rejected', 'In_Progress', 'Completed']
const LEGAL_STATUSES = [...REVIEW_STATUSES, 'Cancelled']
const ALL_STATUSES = ['Pending_Executor', 'Draft', ...REVIEW_STATUSES, 'Declined', 'Cancelled']

export default function HandoverListPage({ title, kicker, path, detailBase, filter = false, legalOnly = false, executorOverview = false }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [ownerId, setOwnerId] = useState()
  const [assignedOnly, setAssignedOnly] = useState(false)
  const query = useWorkspaceData(useCallback(
    () => get(path, {
      page,
      pageSize: PAGE_SIZE,
      status: filter && status ? status : undefined,
      ...(executorOverview && { ownerId, assignedOnly: assignedOnly || undefined }),
    }),
    [path, page, filter, status, executorOverview, ownerId, assignedOnly],
  ))

  return (
    <Page title={title} kicker={kicker}>
      <div className="lv-work-panel">
        {filter && (
          <div className={executorOverview ? 'lv-work-grid' : undefined}>
            <Field label="Trạng thái hồ sơ" as="select" value={status} onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}>
              <option value="">Tất cả</option>
              {(legalOnly ? LEGAL_STATUSES : ALL_STATUSES).map((value) => (
                <option key={value} value={value}>{statusLabel(value)}</option>
              ))}
            </Field>
            {executorOverview && (
              <Field label="Phạm vi phân công" as="select" value={assignedOnly ? 'mine' : 'all'} onChange={(event) => {
                setAssignedOnly(event.target.value === 'mine')
                setPage(1)
              }}>
                <option value="all">Tất cả hồ sơ</option>
                <option value="mine">Chỉ hồ sơ được giao cho tôi</option>
              </Field>
            )}
          </div>
        )}
        {executorOverview && (
          <form className="mb-3" onSubmit={(event) => {
            event.preventDefault()
            const value = event.currentTarget.elements.namedItem('ownerId').valueAsNumber
            setOwnerId(Number.isNaN(value) ? undefined : value)
            setPage(1)
          }} onReset={() => {
            setOwnerId(undefined)
            setPage(1)
          }}>
            <Field label="Mã chủ sở hữu" name="ownerId" type="number" min={1} max={2_147_483_647} step={1} />
            <div className="lv-actions lv-work-actions">
              <button type="submit" className="lv-btn lv-gold">Lọc theo chủ sở hữu</button>
              {ownerId !== undefined && <button type="reset" className="lv-btn lv-ghost">Bỏ lọc chủ sở hữu</button>}
            </div>
          </form>
        )}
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
                      {request.ownerName || request.owner?.fullName ? (
                        <small>
                          Chủ sở hữu: {request.ownerName || request.owner.fullName}
                          {executorOverview && request.owner?.userId != null && ' · Mã ' + request.owner.userId}
                        </small>
                      ) : null}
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
