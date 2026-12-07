import { useState } from 'react'
import { Badge, DataState, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, money, useApiData } from '../../components/workspace/workspaceData'

export default function TransactionsPage({ admin = false }) {
  const [page, setPage] = useState(1)
  const query = useApiData(admin ? '/admin/payment-transactions' : '/payments/me/transactions', page)
  return (
    <Page kicker={admin ? 'Quản trị' : 'Chủ sở hữu'} title="Lịch sử giao dịch" back={admin ? null : { to: '/owner/plans', label: 'Gói dịch vụ' }}>
      <section className="lv-work-panel">
        <DataState query={query}>{({ items, total }) => (
          <>
            {items.length ? <ul className="lv-work-list">
              {items.map((item) => <li key={item.transactionId}>
                <span><strong>{item.planName || item.paymentMethod}</strong><small>{item.transactionCode || 'Giao dịch #' + item.transactionId} · {formatDate(item.createdAt)}</small>
                  {admin && item.userEmail && <small>{item.userEmail}</small>}
                </span>
                <span>{money(item.amount)} <Badge status={item.status} /></span>
              </li>)}
            </ul> : <p className="lv-empty">Không có giao dịch trên trang này.</p>}
            <Pager page={page} setPage={setPage} count={items.length} total={total} loading={query.loading} />
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
