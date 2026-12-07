import { post } from '../../api/workspaceApi'
import { DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

const PATH = '/owner/life-confirmation'

export default function LifeConfirmationPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)
  return (
    <Page kicker="Chủ sở hữu" title="Xác nhận còn sống">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{({ lastConfirmedAliveAt }) => (
          <>
            <p>{lastConfirmedAliveAt ? 'Lần xác nhận gần nhất: ' + formatDate(lastConfirmedAliveAt) : 'Bạn chưa xác nhận còn sống.'}</p>
            <button className="lv-btn lv-gold" type="button" disabled={action.busy || query.loading} onClick={() => action.run(
              () => post(PATH), 'Đã ghi nhận xác nhận của bạn.',
            )}>Tôi vẫn còn sống</button>
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
