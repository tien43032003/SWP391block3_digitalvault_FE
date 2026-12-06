import { post } from '../../api/workspaceApi'
import { Badge, DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

function AdminAlerts() {
  const query = useApiData('/admin/security/alerts')
  return (
    <section className="lv-work-panel">
      <h2>Cảnh báo an ninh</h2>
      <DataState query={query}>{(dashboard) => (
        <>
          <p>{dashboard.activeAlertsCount} cảnh báo · {dashboard.failedActions24h} thao tác thất bại trong 24 giờ</p>
          {dashboard.recentAlerts.length > 0 && <ul className="lv-work-list">
            {dashboard.recentAlerts.map((alert) => <li key={alert.alertId}>
              <span><strong>{alert.title}</strong><small>{alert.description}</small><small>{formatDate(alert.detectedAt)}</small></span>
              <Badge status={alert.severity} />
            </li>)}
          </ul>}
        </>
      )}</DataState>
    </section>
  )
}

function AdminRoles() {
  const query = useApiData('/admin/roles')
  return (
    <section className="lv-work-panel">
      <h2>Vai trò và quyền</h2>
      <DataState query={query}>{(items) => (
        <ul className="lv-work-list">
          {items.map((item) => <li key={item.roleId}>
            <span><strong>{item.roleName}</strong><small>{item.description}</small><small>{item.permissions.join(' · ')}</small></span>
            <small>{item.activeUsersCount} đang hoạt động</small>
          </li>)}
        </ul>
      )}</DataState>
    </section>
  )
}

function AdminIntegrations() {
  const query = useApiData('/admin/integrations')
  const action = useWorkspaceAction(query.reload)
  return (
    <section className="lv-work-panel">
      <h2>Tích hợp</h2>
      <Feedback action={action} />
      <DataState query={query}>{(items) => (
        <ul className="lv-work-list">
          {items.map((item) => <li key={item.serviceId}>
            <span><strong>{item.serviceName}</strong><small>{item.provider} · {formatDate(item.lastCheckedAt)}</small></span>
            <Badge status={item.status} />
            <button className="lv-btn lv-ghost" type="button" disabled={action.busy || query.loading} onClick={() => action.run(async () => {
              const result = await post('/admin/integrations/' + encodeURIComponent(item.serviceId) + '/ping')
              if (!result.success) throw new Error(result.message)
            }, 'Dịch vụ phản hồi. Đã cập nhật trạng thái.')}>Kiểm tra kết nối</button>
          </li>)}
        </ul>
      )}</DataState>
    </section>
  )
}

export default function AdminSecurityPage() {
  return (
    <Page kicker="Quản trị" title="An ninh hệ thống">
      <div className="lv-work-stack"><AdminAlerts /><AdminRoles /><AdminIntegrations /></div>
    </Page>
  )
}
