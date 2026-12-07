import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { get, post } from '../../api/workspaceApi'
import { Badge, DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, money, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'

const QUOTE_ERRORS = {
  UPGRADE_PRICE_TOO_LOW: 'Trong ba ngày đầu, chỉ có thể nâng cấp lên gói giá cao hơn.',
  PLAN_CHANGE_LOCKED: 'Chưa đến thời điểm được đổi gói.',
  SCHEDULED_PLAN_EXISTS: 'Bạn đã có một gói đang chờ kích hoạt.',
}

function PlanQuote({ plan, onComplete, onCancel }) {
  const query = useWorkspaceData(useCallback(() => get('/payments/quote', { planId: plan.planId }), [plan.planId]))
  const action = useWorkspaceAction(onComplete)

  async function checkout() {
    const result = await post('/payments/vnpay/checkout', { planId: plan.planId })
    if (result.paymentUrl) window.location.assign(result.paymentUrl)
    return result.paymentUrl
  }

  return (
    <section className="lv-work-panel">
      <h2>Xác nhận gói {plan.planName}</h2>
      <Feedback action={action} />
      <DataState query={query}>{(quote) => quote.allowed ? (
        <>
          <dl className="lv-work-details">
            <div><dt>Cần thanh toán</dt><dd>{money(quote.amountDue)}</dd></div>
            <div><dt>Kích hoạt</dt><dd>{formatDate(quote.startsAt)}</dd></div>
            {plan.price > 0 && <div><dt>Hết hạn</dt><dd>{formatDate(quote.endsAt)}</dd></div>}
          </dl>
          <div className="lv-actions lv-work-actions mt-3">
            <button type="button" className="lv-btn lv-gold" disabled={action.busy || query.loading} onClick={() => action.run(checkout)}>
              {action.busy ? 'Đang xử lý…' : quote.amountDue > 0 ? 'Tiếp tục đến VNPay' : 'Xác nhận chọn gói'}
            </button>
            <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={onCancel}>Hủy</button>
          </div>
        </>
      ) : (
        <>
          <p role="status">{quote.reasonMessage || QUOTE_ERRORS[quote.reasonCode] || 'Hiện chưa thể chọn gói này.'}</p>
          <button type="button" className="lv-btn lv-ghost" onClick={onCancel}>Đóng báo giá</button>
        </>
      )}</DataState>
    </section>
  )
}

export default function PlansPage() {
  const plans = useApiData('/payments/plans')
  const current = useApiData('/payments/me/subscription')
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  return (
    <Page title="Gói dịch vụ" kicker="Chủ sở hữu" controls={<Link className="lv-btn lv-ghost" to="/owner/transactions">Lịch sử giao dịch</Link>}>
      <div className="lv-work-stack">
        {notice && <p className="lv-notice" role="status">{notice}</p>}
        <section className="lv-work-panel">
          <h2>Gói hiện tại</h2>
          <DataState query={current}>{({ subscription, scheduledSubscription, isReadOnly, renewalWindowStartsAt }) => (
            <>
              {subscription ? <p>{subscription.plan.planName} <Badge status={subscription.status} />{subscription.plan.price > 0 && ' · Đến ' + formatDate(subscription.endDate)}</p> : <p>Chưa có gói đang hoạt động.</p>}
              {scheduledSubscription && <p>Gói tiếp theo: {scheduledSubscription.plan.planName} · Từ {formatDate(scheduledSubscription.startDate)}</p>}
              {renewalWindowStartsAt && <p>Có thể gia hạn từ {formatDate(renewalWindowStartsAt)}.</p>}
              {isReadOnly && <p className="lv-alert" role="status">Gói đã hết hạn. Gia hạn để tiếp tục thay đổi két và tài sản.</p>}
            </>
          )}</DataState>
        </section>
        <DataState query={plans}>{(items) => items.length ? (
          <div className="lv-work-grid">
            {items.map((plan) => <section className="lv-work-panel" key={plan.planId}>
              <h2>{plan.planName}</h2>
              <p>{money(plan.price)}{plan.price > 0 && ' / ' + plan.durationDays + ' ngày'}</p>
              <p>{plan.maxVaults} két · {new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(plan.maxStorageBytes / (1024 ** 2))} MiB</p>
              <button type="button" className="lv-btn lv-gold" disabled={selected !== null} onClick={() => {
                setNotice('')
                setSelected(plan)
              }}>Xem báo giá</button>
            </section>)}
          </div>
        ) : <p className="lv-empty">Hiện chưa có gói dịch vụ.</p>}</DataState>
        {selected && <PlanQuote key={selected.planId} plan={selected} onCancel={() => setSelected(null)} onComplete={(redirect) => {
          if (!redirect) {
            setSelected(null)
            current.reload()
            setNotice('Đã lưu lựa chọn gói.')
          }
        }} />}
      </div>
    </Page>
  )
}
