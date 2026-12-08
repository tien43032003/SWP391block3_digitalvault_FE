import { useParams } from 'react-router-dom'
import { post } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import { disputeStatusLabel } from '../handovers/disputeStatus'

// Người thụ hưởng gửi và theo dõi khiếu nại của một hồ sơ
export default function BeneficiaryDisputePage() {
  const { handoverId } = useParams()
  const path = '/beneficiary/handovers/' + handoverId + '/disputes'
  const query = useApiData(path)
  const action = useWorkspaceAction(query.reload)

  return (
    <Page kicker="Người thụ hưởng" title="Khiếu nại" back={{ to: '/beneficiary/handovers/' + handoverId, label: 'Hồ sơ #' + handoverId }}>
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{(items) => (
          <>
            {items.map((item) => <article key={item.disputeId}>
              <h2>{disputeStatusLabel(item.status)}</h2>
              <p>{item.reason}</p>
              <p><small>Gửi lúc {formatDate(item.createdAt)} · Hạn xử lý {formatDate(item.dueAt)}</small></p>
              {item.resolution && <p>Kết luận: {item.resolution}</p>}
            </article>)}
            {items.some((item) => item.status === 'Open') ? (
              <p className="lv-notice">Tài sản đang bị khóa cho đến khi người thẩm định xử lý xong khiếu nại.</p>
            ) : (
              <ActionForm label="Gửi khiếu nại" busy={action.busy} onSubmit={(form) => action.run(
                () => post(path, { reason: form.get('reason').trim() }), 'Đã gửi khiếu nại.',
              )}>
                <p><small>Khi bạn gửi khiếu nại, không ai tải được giấy tờ của tài sản này cho đến khi có kết luận.</small></p>
                <Field label="Lý do khiếu nại" as="textarea" name="reason" rows={4} maxLength={2000} required />
              </ActionForm>
            )}
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
