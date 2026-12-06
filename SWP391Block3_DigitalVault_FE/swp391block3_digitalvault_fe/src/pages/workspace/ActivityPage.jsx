import { useState } from 'react'
import { Badge, DataState, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'

export default function ActivityPage({ admin = false }) {
  const [page, setPage] = useState(1)
  const query = useApiData(admin ? '/admin/audit-logs' : '/owner/activity-logs', admin ? page : undefined)
  return (
    <Page kicker={admin ? 'Quản trị' : 'Chủ sở hữu'} title={admin ? 'Nhật ký hệ thống' : 'Nhật ký hoạt động'}>
      <section className="lv-work-panel">
        <DataState query={query}>{(data) => {
          const items = admin ? data.items : data
          return (
            <>
              {items.length ? <ul className="lv-work-list">
                {items.map((item) => <li key={item.logId}>
                  <span><strong>{item.action}</strong><small>{formatDate(item.timestamp)}</small>
                    {admin && item.userEmail && <small>{item.userEmail}</small>}
                    {item.entityType && <small>{item.entityType}{item.entityId != null ? ' #' + item.entityId : ''}</small>}
                  </span>
                  <Badge status={item.result} />
                </li>)}
              </ul> : <p className="lv-empty">Chưa có mục nhật ký trên trang này.</p>}
              {admin && <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />}
            </>
          )
        }}</DataState>
      </section>
    </Page>
  )
}
