import { Link, useSearchParams } from 'react-router-dom'
import { useCallback } from 'react'
import { get } from '../../api/workspaceApi'
import { Badge, DataState, Page } from '../../components/workspace/WorkspaceUi'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'
import '../../components/workspace/workspace.css'

export default function PaymentReturnPage() {
  const [params] = useSearchParams()
  const serialized = params.toString()
  const gatewayCallback = params.has('vnp_SecureHash')
  const query = useWorkspaceData(useCallback(
    () => gatewayCallback ? get('/payments/vnpay/return', new URLSearchParams(serialized)) : Promise.resolve(null),
    [gatewayCallback, serialized],
  ))
  const code = params.get('code')

  return (
    <div className="lv-app">
      <div className="lv-wrap">
        <Page kicker="VNPay" title="Kết quả thanh toán">
          <section className="lv-work-panel">
            <DataState query={query}>{(verified) => (
              <>
                {(verified?.transactionCode || code) && <p>Mã giao dịch: {verified?.transactionCode || code}</p>}
                {verified?.status && <p><Badge status={verified.status} /></p>}
                <p>Xem lịch sử giao dịch để kiểm tra trạng thái mới nhất do hệ thống ghi nhận.</p>
              </>
            )}</DataState>
            <Link className="lv-btn lv-gold" to="/owner/transactions">Xem lịch sử giao dịch</Link>
          </section>
        </Page>
      </div>
    </div>
  )
}
