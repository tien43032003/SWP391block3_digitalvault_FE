import { useState } from 'react'
import { post, put } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

const PATH = '/admin/asset-types'

function TypeRow({ type, action }) {
  const [renaming, setRenaming] = useState(false)
  const save = (changes, message) => action.run(
    () => put(PATH + '/' + type.typeId, { name: type.name, isActive: type.isActive, sortOrder: type.sortOrder, ...changes }),
    message,
  )

  return (
    <li>
      <span>
        <strong>{type.name}</strong>
        <small>{type.code} · {type.isActive ? 'Đang dùng' : 'Đã tắt'}</small>
      </span>
      {renaming ? (
        <ActionForm label={'Đổi tên loại ' + type.code} submit="Lưu tên" busy={action.busy} onSubmit={async (form) => {
          const ok = await save({ name: form.get('name').trim() }, 'Đã đổi tên.')
          if (ok) setRenaming(false)
          return ok
        }}>
          <Field label={'Tên mới của ' + type.name} name="name" defaultValue={type.name} maxLength={100} required />
        </ActionForm>
      ) : (
        <div className="lv-actions lv-work-actions">
          <button type="button" className="lv-btn lv-ghost" disabled={action.busy} aria-label={'Đổi tên ' + type.name} onClick={() => setRenaming(true)}>Đổi tên</button>
          <button type="button" className="lv-btn lv-ghost" disabled={action.busy} aria-label={(type.isActive ? 'Tắt ' : 'Bật ') + type.name}
            onClick={() => save({ isActive: !type.isActive }, type.isActive ? 'Đã tắt loại.' : 'Đã bật loại.')}>
            {type.isActive ? 'Tắt' : 'Bật'}
          </button>
        </div>
      )}
    </li>
  )
}

// Admin quản lý danh mục loại tài sản. Không xoá hẳn, chỉ tắt để tài sản cũ vẫn đọc được
export default function AdminAssetTypesPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)

  return (
    <Page kicker="Quản trị" title="Loại tài sản">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{(items) => (
          <>
            <ul className="lv-work-list">
              {items.map((type) => <TypeRow key={type.typeId} type={type} action={action} />)}
            </ul>
            <ActionForm label="Thêm loại" busy={action.busy} onSubmit={(form) => action.run(
              () => post(PATH, {
                code: form.get('code').trim(),
                name: form.get('name').trim(),
                sortOrder: Math.max(0, ...items.map((type) => type.sortOrder)) + 1,
              }),
              'Đã thêm loại tài sản.',
            )}>
              <Field label="Mã (chữ không dấu)" name="code" maxLength={50} pattern="[A-Za-z0-9_\-]+" required />
              <Field label="Tên hiển thị" name="name" maxLength={100} required />
            </ActionForm>
          </>
        )}</DataState>
      </section>
    </Page>
  )
}
