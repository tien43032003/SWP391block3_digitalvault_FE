import { put } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

const PATH = '/admin/settings'

// Admin chỉnh các thông số hệ thống, chỉ gửi những giá trị đã thay đổi
export default function AdminSettingsPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)

  return (
    <Page kicker="Quản trị" title="Cấu hình">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{(settings) => (
          <ActionForm label="Lưu cấu hình" busy={action.busy} onSubmit={(form) => {
            const items = settings
              .map(({ key }) => ({ key, value: form.get(key).trim() }))
              .filter((item, index) => item.value !== settings[index].value)
            // Không trả về true để form giữ nguyên giá trị vừa nhập
            if (items.length > 0) action.run(() => put(PATH, { items }), 'Đã lưu cấu hình.')
          }}>
            {settings.map((setting) => (
              <Field key={setting.key} label={setting.description || setting.key} name={setting.key}
                type="number" min="1" step="1" defaultValue={setting.value} required />
            ))}
          </ActionForm>
        )}</DataState>
      </section>
    </Page>
  )
}
