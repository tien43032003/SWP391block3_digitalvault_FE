import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { BENEFICIARY_OTP_REQUIRED_EVENT, requiresBeneficiaryOtp } from '../../api/axiosClient'
import { post } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

function VerifyBeneficiary({ onVerified }) {
  const [challenge, setChallenge] = useState(null)
  const request = useWorkspaceAction(setChallenge)
  const verify = useWorkspaceAction(onVerified)
  return (
    <Page kicker="Người thụ hưởng" title="Xác minh quyền truy cập">
      <section className="lv-work-panel">
        <p>Nhận mã qua email của tài khoản để xem hồ sơ và tài sản thụ hưởng.</p>
        <Feedback action={request} />
        <Feedback action={verify} />
        <button className="lv-btn lv-ghost" type="button" disabled={request.busy || verify.busy} onClick={() => request.run(
          () => post('/beneficiary/otp/request'), 'Đã gửi mã xác minh qua email.',
        )}>{request.busy ? 'Đang gửi…' : challenge ? 'Gửi lại mã' : 'Gửi mã xác minh'}</button>
        {challenge && <ActionForm key={challenge.challengeId} label="Xác minh mã" busy={verify.busy || request.busy} onSubmit={(form) => verify.run(
          () => post('/beneficiary/otp/verify', { challengeId: challenge.challengeId, code: form.get('code').trim() }),
        )}>
          <Field label="Mã xác minh" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
        </ActionForm>}
      </section>
    </Page>
  )
}

export default function BeneficiaryGate() {
  const layout = useLayoutContext()
  const query = useApiData('/beneficiary/assets', 1)
  const [expires, setExpires] = useState(null)
  const [revoked, setRevoked] = useState(false)

  useEffect(() => {
    function expire() {
      setRevoked(true)
      setExpires(null)
    }
    window.addEventListener(BENEFICIARY_OTP_REQUIRED_EVENT, expire)
    const timer = expires === null ? null : window.setTimeout(expire, Math.max(0, expires - Date.now()))
    return () => {
      window.removeEventListener(BENEFICIARY_OTP_REQUIRED_EVENT, expire)
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [expires])

  if (expires !== null || (!revoked && query.data)) return <Outlet context={layout} />
  if (revoked || requiresBeneficiaryOtp(query.error)) {
    return <VerifyBeneficiary onVerified={({ validForSeconds }) => {
      setRevoked(false)
      setExpires(Date.now() + validForSeconds * 1000)
    }} />
  }
  return <DataState query={query}>{() => null}</DataState>
}
