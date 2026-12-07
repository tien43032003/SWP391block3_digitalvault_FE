import { useState } from 'react'
import { post } from '../../api/workspaceApi'
import { DataState, Feedback, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

export default function NotificationsPage() {
  const [page, setPage] = useState(1)
  const query = useApiData('/notifications', page)
  const action = useWorkspaceAction(query.reload)
  return (
    <Page kicker="Tài khoản" title="Thông báo">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{({ items }) => (
          <>
            {items.length ? <ul className="lv-work-list">
              {items.map((item) => <li key={item.notificationId}>
                <span><strong>{item.title}</strong><small>{formatDate(item.createdAt)}</small><span className="lv-work-message">{item.message}</span></span>
                {item.isRead ? <small>Đã đọc</small> : <button type="button" className="lv-btn lv-ghost" disabled={action.busy || query.loading} onClick={() => action.run(
                  () => post('/notifications/' + item.notificationId + '/read'), 'Đã đánh dấu đã đọc.',
                )}>Đánh dấu đã đọc</button>}
              </li>)}
            </ul> : <p className="lv-empty">Chưa có thông báo trên trang này.</p>}
            <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
