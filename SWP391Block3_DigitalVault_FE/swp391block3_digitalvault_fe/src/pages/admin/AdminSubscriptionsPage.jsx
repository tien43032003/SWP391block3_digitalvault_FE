import { useState } from 'react'
import { Badge, DataState, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, money, useApiData } from '../../components/workspace/workspaceData'

export default function AdminSubscriptionsPage() {
  const [page, setPage] = useState(1)
  const subscriptions = useApiData('/admin/user-subscriptions', page)
  const statistics = useApiData('/admin/subscription-plans/statistics')
  return (
    <Page kicker="Quản trị" title="Đăng ký gói dịch vụ">
      <div className="lv-work-stack">
        <section className="lv-work-panel">
          <h2>Thống kê theo gói</h2>
          <DataState query={statistics}>{(items) => items.length ? (
            <ul className="lv-work-list">
              {items.map((item) => <li key={item.planId}>
                <span><strong>{item.planName}</strong><small>{item.activeUsersCount} đang dùng · {item.scheduledUsersCount} đang chờ</small></span>
                <span>{money(item.totalRevenue)}</span>
              </li>)}
            </ul>
          ) : <p className="lv-empty">Chưa có thống kê.</p>}</DataState>
        </section>
        <section className="lv-work-panel">
          <h2>Đăng ký của người dùng</h2>
          <DataState query={subscriptions}>{({ items, total }) => (
            <>
              {items.length ? <ul className="lv-work-list">
                {items.map((item) => <li key={item.subscriptionId}>
                  <span><strong>{item.planName || 'Gói #' + item.planId}</strong><small>{item.userEmail || 'Người dùng #' + item.userId}</small>
                    <small>{formatDate(item.startDate)} – {formatDate(item.endDate)}</small>
                  </span>
                  <Badge status={item.status} />
                </li>)}
              </ul> : <p className="lv-empty">Không có đăng ký trên trang này.</p>}
              <Pager page={page} setPage={setPage} count={items.length} total={total} loading={subscriptions.loading} />
            </>
          )}</DataState>
        </section>
      </div>
    </Page>
  )
}
