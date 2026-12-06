import { useState } from 'react'
import { post, put } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

const PROFILE = '/owner/profile'

function ChangePassword() {
  const [challenge, setChallenge] = useState(null)
  const request = useWorkspaceAction(setChallenge)
  const confirm = useWorkspaceAction(() => setChallenge(null))
  return (
    <section className="lv-work-panel">
      <h2>Đổi mật khẩu</h2>
      <Feedback action={request} />
      <Feedback action={confirm} />
      {challenge ? <ActionForm label="Xác nhận đổi mật khẩu" busy={confirm.busy} onSubmit={(form) => confirm.run(
        () => post('/auth/change-password/confirm', { challengeId: challenge.challengeId, code: form.get('code').trim() }),
        'Đã đổi mật khẩu.',
      )}>
        <Field label="Mã xác nhận từ email" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required />
        <button className="lv-btn lv-ghost me-2" type="button" onClick={() => setChallenge(null)}>Quay lại</button>
      </ActionForm> : <ActionForm label="Gửi mã đổi mật khẩu" busy={request.busy} onSubmit={(form) => request.run(
        () => post('/auth/change-password/request', {
          oldPassword: form.get('oldPassword'),
          newPassword: form.get('newPassword'),
          confirmPassword: form.get('confirmPassword'),
        }),
      )}>
        <Field label="Mật khẩu hiện tại" name="oldPassword" type="password" autoComplete="current-password" required />
        <Field label="Mật khẩu mới" name="newPassword" type="password" autoComplete="new-password" minLength={12} required />
        <Field label="Nhập lại mật khẩu mới" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required />
      </ActionForm>}
    </section>
  )
}

export default function OwnerAccountPage() {
  const query = useApiData(PROFILE)
  const profileAction = useWorkspaceAction(query.reload)
  const twoFactorAction = useWorkspaceAction(query.reload)

  return (
    <Page kicker="Chủ sở hữu" title="Hồ sơ và bảo mật">
      <DataState query={query}>{(profile) => (
        <div className="lv-work-grid">
          <section className="lv-work-panel">
            <h2>Hồ sơ cá nhân</h2>
            <p>{profile.email}</p>
            <Feedback action={profileAction} />
            <ActionForm key={profile.fullName + ':' + profile.phone} label="Lưu hồ sơ cá nhân" busy={profileAction.busy || query.loading} onSubmit={(form) => profileAction.run(
              () => put(PROFILE, { fullName: form.get('fullName').trim(), phone: form.get('phone').trim() || null }), 'Đã lưu hồ sơ.',
            )}>
              <Field name="fullName" label="Họ và tên" defaultValue={profile.fullName} maxLength={100} required />
              <Field name="phone" label="Số điện thoại" type="tel" defaultValue={profile.phone ?? ''} maxLength={20} />
            </ActionForm>
          </section>
          <section className="lv-work-panel">
            <h2>Xác thực hai lớp</h2>
            <p>{profile.twoFactorEnabled ? 'Đang bật' : 'Đang tắt'}</p>
            <Feedback action={twoFactorAction} />
            <button type="button" className="lv-btn lv-gold" disabled={twoFactorAction.busy || query.loading} onClick={() => twoFactorAction.run(
              () => put('/owner/security/two-factor', { enabled: !profile.twoFactorEnabled }),
              'Đã cập nhật xác thực hai lớp.',
            )}>{profile.twoFactorEnabled ? 'Tắt xác thực hai lớp' : 'Bật xác thực hai lớp'}</button>
            {profile.passwordChangedAt && <p className="mt-3">Đổi mật khẩu gần nhất: {formatDate(profile.passwordChangedAt)}</p>}
          </section>
          <ChangePassword />
        </div>
      )}</DataState>
    </Page>
  )
}
