import { useCallback, useState } from 'react'
import { get, post, put } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, Feedback, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'

const PATH = '/admin/users'
const ROLES = [
  ['Owner', 'Chủ sở hữu'], ['Executor', 'Người thi hành'], ['LegalVerifier', 'Người thẩm định'],
  ['Beneficiary', 'Người thụ hưởng'], ['Admin', 'Quản trị viên'],
]

function RoleFields({ selected = [] }) {
  return <fieldset className="mb-3">
    <legend className="lv-work-legend">Vai trò</legend>
    {ROLES.map(([role, label]) => (
      <label key={role} className="lv-work-choice"><input type="checkbox" name="roles" value={role} defaultChecked={selected.includes(role)} /> {label}</label>
    ))}
  </fieldset>
}

function UserFields({ user }) {
  return (
    <>
      <Field label="Họ và tên" name="fullName" defaultValue={user?.fullName} maxLength={100} required />
      {!user && <Field label="Email" name="email" type="email" maxLength={150} required />}
      <Field label="Số điện thoại" name="phone" type="tel" defaultValue={user?.phone ?? ''} maxLength={20} />
      <Field label="Số định danh" name="identityNumber" defaultValue={user?.identityNumber ?? ''} maxLength={20} />
    </>
  )
}

function profileInput(form) {
  return {
    fullName: form.get('fullName').trim(),
    phone: form.get('phone').trim() || '',
    identityNumber: form.get('identityNumber').trim() || '',
  }
}

function UserEditor({ user, reload }) {
  const path = PATH + '/' + user.userId
  const action = useWorkspaceAction(reload)
  return (
    <div className="lv-work-grid w-100 mt-2">
      <div className="lv-work-panel">
        <h3>Hồ sơ</h3>
        <Feedback action={action} />
        <ActionForm key={JSON.stringify([user.fullName, user.phone, user.identityNumber])} label="Lưu hồ sơ" busy={action.busy} onSubmit={(form) => action.run(
          () => put(path, profileInput(form)), 'Đã lưu hồ sơ người dùng.',
        )}><UserFields user={user} /></ActionForm>
      </div>
      <div className="lv-work-panel">
        <h3>Quyền truy cập</h3>
        <ActionForm key={user.roles.join(',')} label="Lưu vai trò" busy={action.busy} onSubmit={(form) => action.run(
          () => put(path + '/roles', { roles: form.getAll('roles') }), 'Đã cập nhật vai trò.',
        )}><RoleFields selected={user.roles} /></ActionForm>
        <ActionForm key={user.status} label="Lưu trạng thái" busy={action.busy} onSubmit={(form) => action.run(
          () => put(path + '/status', { status: form.get('status') }), 'Đã cập nhật trạng thái.',
        )}>
          <Field label="Trạng thái" name="status" as="select" defaultValue={user.status}>
            <option value="Active">Đang hoạt động</option>
            <option value="Locked">Đã khóa</option>
            <option value="Disabled">Đã vô hiệu hóa</option>
          </Field>
        </ActionForm>
        <ActionForm label="Đặt lại mật khẩu" busy={action.busy} onSubmit={(form) => action.run(
          () => post(path + '/reset-password', { newPassword: form.get('newPassword') }), 'Đã đặt lại mật khẩu.',
        )}>
          <Field label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password" minLength={12} required />
        </ActionForm>
      </div>
    </div>
  )
}

export default function AdminUsersPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const query = useWorkspaceData(useCallback(() => get(PATH, { page, pageSize: 20, search }), [page, search]))
  const action = useWorkspaceAction(() => {
    setPage(1)
    setSearch('')
    setCreating(false)
    query.reload()
  })
  return (
    <Page kicker="Quản trị" title="Người dùng" controls={<button type="button" className="lv-btn lv-gold" onClick={() => setCreating(!creating)}>{creating ? 'Đóng biểu mẫu' : 'Tạo tài khoản'}</button>}>
      <Feedback action={action} />
      <div className="lv-work-stack">
        {creating && <section className="lv-work-panel">
          <h2>Tạo tài khoản</h2>
          <ActionForm label="Tạo tài khoản" busy={action.busy} onSubmit={(form) => action.run(
            () => post(PATH, {
              ...profileInput(form), email: form.get('email').trim(), password: form.get('password'), roles: form.getAll('roles'),
            }), 'Đã tạo tài khoản.',
          )}>
            <UserFields />
            <Field label="Mật khẩu ban đầu" name="password" type="password" autoComplete="new-password" minLength={12} required />
            <RoleFields selected={['Owner']} />
          </ActionForm>
        </section>}
        <section className="lv-work-panel">
          <Field label="Tìm theo tên hoặc email" type="search" value={search} onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
            setEditing(null)
          }} />
          <DataState query={query}>{({ items }) => (
            <>
              {items.length ? <ul className="lv-work-list">
                {items.map((user) => <li key={user.userId}>
                  <span><strong>{user.fullName}</strong><small>{user.email}</small><small>{user.roles.join(', ')}</small></span>
                  <Badge status={user.status} />
                  <button className="lv-btn lv-ghost" type="button" aria-expanded={editing === user.userId} onClick={() => setEditing(editing === user.userId ? null : user.userId)}>
                    {editing === user.userId ? 'Đóng chỉnh sửa' : 'Quản lý tài khoản'}
                  </button>
                  {editing === user.userId && <UserEditor user={user} reload={query.reload} />}
                </li>)}
              </ul> : <p className="lv-empty">Không có người dùng trên trang này.</p>}
              <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
            </>
          )}</DataState>
        </section>
      </div>
    </Page>
  )
}
