import { post } from '../../api/workspaceApi'
import { DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import BananaTree from './BananaTree'
import { gardenState } from './garden'

const PATH = '/owner/life-confirmation'

// Vườn ký ức: mỗi lần tưới cây là một lần điểm danh
export default function LifeConfirmationPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)
  return (
    <Page kicker="Chủ sở hữu" title="Vườn ký ức">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{(data) => {
          const { stage, wilted } = gardenState(data)
          return (
            <div className="lv-garden">
              <BananaTree stage={stage} wilted={wilted} watering={action.busy} />
              <p><strong>{wilted ? 'Cây đang héo, tưới ngay nhé!' : stage === 0 ? 'Gieo mầm đầu tiên cho khu vườn của bạn.' : 'Cây của bạn đang xanh tốt.'}</strong></p>
              {data.lastConfirmedAliveAt && <p>Lần tưới gần nhất: {formatDate(data.lastConfirmedAliveAt)}</p>}
              {data.nextDueAt && <p>Tưới tiếp trước: {formatDate(data.nextDueAt)}</p>}
              {data.totalCheckIns != null && <p>Số lần đã tưới: {data.totalCheckIns}</p>}
              <button className="lv-btn lv-gold" type="button" disabled={action.busy || query.loading} onClick={() => action.run(
                () => post(PATH), 'Cây đã được tưới. Hẹn gặp lại bạn!',
              )}>Tưới cây</button>
              <p><small>Tưới cây đều đặn để hệ thống biết bạn vẫn ổn. Nếu bỏ lỡ quá thời gian ân hạn, quy trình bàn giao tài sản có thể được khởi động.</small></p>
            </div>
          )
        }}</DataState>
      </section>
    </Page>
  )
}
