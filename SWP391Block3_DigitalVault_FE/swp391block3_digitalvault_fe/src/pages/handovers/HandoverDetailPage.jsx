import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { fileForm, post } from '../../api/workspaceApi'
import { FileField } from '../../components/workspace/FilePreview'
import { ActionForm, Badge, DataState, DocumentFields, Documents, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import HandoverReviewContext from './HandoverReviewContext'

const PORTALS = {
  Owner: { title: 'Chủ sở hữu', route: '/owner/handovers', api: '/owner/handovers' },
  Executor: { title: 'Người thi hành', route: '/executor/handovers', api: '/executor/handovers' },
  LegalVerifier: { title: 'Người thẩm định', route: '/verifier/handovers', api: '/legal/handovers' },
}
const allocationFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

function ButtonAction({ label, action, onClick }) {
  return <button type="button" className="lv-btn lv-gold" disabled={action.busy} onClick={onClick}>{label}</button>
}

function OwnerActions({ path, status, action }) {
  if (!['Pending_Executor', 'Draft', 'Rejected'].includes(status)) return null
  return <ButtonAction label="Hủy hồ sơ" action={action} onClick={() => {
    if (window.confirm('Hủy hồ sơ bàn giao này?')) action.run(() => post(path + '/cancel'), 'Đã hủy hồ sơ.')
  }} />
}

function ExecutorIntake({ path, action }) {
  return (
    <>
      <ButtonAction label="Tiếp nhận hồ sơ" action={action} onClick={() => action.run(
        () => post(path + '/accept'), 'Đã tiếp nhận hồ sơ.',
      )} />
      <ActionForm label="Từ chối tiếp nhận" busy={action.busy} onSubmit={(form) => action.run(
        () => post(path + '/decline', { reason: form.get('reason').trim() }), 'Đã từ chối tiếp nhận.',
      )}>
        <Field label="Lý do từ chối" as="textarea" name="reason" required rows={2} maxLength={2000} />
      </ActionForm>
    </>
  )
}

function ExecutorPreparation({ path, documents, action }) {
  const verifiers = useApiData(path + '/legal-verifiers')
  const hasDeathCertificate = documents.some((doc) => doc.purpose === 'DeathCertificate')
  return (
    <div className="lv-work-grid">
      <div>
        <ActionForm label="Nộp giấy chứng tử" busy={action.busy} onSubmit={(form) => action.run(
          () => post(path + '/death-certificate', fileForm({ File: form.get('File'), Signature: form.get('Signature') })),
          'Đã nộp giấy chứng tử.',
        )}>
          <DocumentFields fileLabel="Tệp giấy chứng tử" />
        </ActionForm>
        <ActionForm label="Tải bằng chứng bổ sung" busy={action.busy} onSubmit={(form) => action.run(
          () => post(path + '/documents', fileForm({ File: form.get('File'), Signature: form.get('Signature') })),
          'Đã tải bằng chứng.',
        )}>
          <DocumentFields fileLabel="Tệp bằng chứng bổ sung" />
        </ActionForm>
      </div>
      <div>
        <h3>Gửi hồ sơ thẩm định</h3>
        {!hasDeathCertificate ? <p>Nộp giấy chứng tử trước khi gửi hồ sơ.</p> : (
          <DataState query={verifiers}>{(options) => options.length ? (
            <ActionForm label="Gửi thẩm định" busy={action.busy} onSubmit={(form) => action.run(
              () => post(path + '/legal-verifications', fileForm({
                VerifierId: form.get('VerifierId'), Comment: form.get('Comment').trim(),
                Evidence: form.get('Evidence'), Signature: form.get('Signature'),
              })), 'Đã gửi thẩm định.',
            )}>
              <Field label="Người thẩm định" name="VerifierId" as="select" defaultValue="" required>
                <option value="" disabled>Chọn người thẩm định</option>
                {options.map((person) => <option key={person.userId} value={person.userId}>{person.fullName}</option>)}
              </Field>
              <DocumentFields fileLabel="Tệp bằng chứng gửi thẩm định" fileName="Evidence" />
              <Field label="Ghi chú" name="Comment" as="textarea" maxLength={2000} rows={2} />
            </ActionForm>
          ) : <p>Hiện chưa có người thẩm định phù hợp.</p>}</DataState>
        )}
      </div>
    </div>
  )
}

function ExecutorActions({ path, request, action }) {
  const { status, documents = [] } = request
  if (status === 'Pending_Executor') return <ExecutorIntake path={path} action={action} />
  if (['Draft', 'Rejected', 'Additional_Info'].includes(status)) {
    return <ExecutorPreparation path={path} documents={documents} action={action} />
  }
  if (status === 'Approved') {
    return <ButtonAction label="Bắt đầu bàn giao" action={action} onClick={() => action.run(
      () => post(path + '/start'), 'Đã bắt đầu bàn giao.',
    )} />
  }
  if (status === 'In_Progress') {
    return (
      <ActionForm label="Hoàn tất bàn giao" busy={action.busy} onSubmit={(form) => action.run(
        () => post(path + '/complete', form), 'Đã hoàn tất bàn giao.',
      )}>
        <DocumentFields fileLabel="Tệp biên bản bàn giao" />
      </ActionForm>
    )
  }
  return null
}

const DECISIONS = {
  approve: 'Phê duyệt',
  reject: 'Từ chối thẩm định',
  'request-additional-information': 'Yêu cầu bổ sung',
}

function LegalActions({ path, action }) {
  const [decision, setDecision] = useState('')
  const [validation, setValidation] = useState('')
  const allowsFiles = decision === 'approve' || decision === 'reject'

  return (
    <ActionForm label="Gửi quyết định thẩm định" busy={action.busy} onSubmit={(form) => {
      const comment = form.get('Comment').trim()
      const file = allowsFiles ? form.get('File') : null
      const signature = allowsFiles ? form.get('Signature') : null
      if (!comment) {
        setValidation('Nhập nội dung thẩm định.')
        return false
      }
      setValidation('')
      return action.run(
        () => post(path + '/' + decision, file?.name ? fileForm({ Comment: comment, File: file, Signature: signature }) : { comment }),
        'Đã lưu quyết định thẩm định.',
      )
    }}>
      <Field label="Quyết định" name="decision" as="select" required value={decision} onChange={(event) => {
        setDecision(event.target.value)
        setValidation('')
      }}>
        <option value="" disabled>Chọn quyết định</option>
        {Object.entries(DECISIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>
      <Field label="Nội dung thẩm định" name="Comment" as="textarea" rows={3} maxLength={2000} required />
      {allowsFiles && <>
        <FileField label="Tệp quyết định (tùy chọn)" name="File" accept=".pdf,.png,.jpg,.jpeg,.txt" />
      </>}
      {validation && <p className="lv-field-error" role="alert">{validation}</p>}
    </ActionForm>
  )
}

function HandoverContents({ portal, role, request, verification, path, query }) {
  const mutation = useWorkspaceAction(query.reload)
  const action = { ...mutation, busy: mutation.busy || query.loading }
  const { requestId, status, cases = [], documents = [] } = request
  const ownerCanAct = role === 'Owner' && ['Pending_Executor', 'Draft', 'Rejected'].includes(status)
  const executorCanAct = role === 'Executor' && ['Pending_Executor', 'Draft', 'Rejected', 'Additional_Info', 'Approved', 'In_Progress'].includes(status)
  const legalCanAct = role === 'LegalVerifier' && status === 'Pending_Legal' && verification?.status === 'Pending'

  return (
    <Page kicker={portal.title} title={'Hồ sơ #' + requestId} back={{ to: portal.route, label: 'Danh sách hồ sơ' }} controls={<Badge status={status} />}>
      <div className="lv-work-stack">
        <section className="lv-work-panel">
          <h2>{request.vaultName || 'Thông tin bàn giao'}</h2>
          <dl className="lv-work-details">
            <div><dt>Chủ sở hữu</dt><dd>{request.ownerName || request.owner?.fullName || '—'}</dd></div>
            <div><dt>Người thi hành</dt><dd>{request.executorName || '—'}</dd></div>
            <div><dt>Ngày tạo</dt><dd>{formatDate(request.initiatedAt)}</dd></div>
            {request.completedAt && <div><dt>Hoàn tất</dt><dd>{formatDate(request.completedAt)}</dd></div>}
            {request.declineReason && <div><dt>Lý do từ chối tiếp nhận</dt><dd>{request.declineReason}</dd></div>}
            {(request.legalComment || verification?.comment) && <div><dt>Nhận xét thẩm định</dt><dd>{verification?.comment || request.legalComment}</dd></div>}
          </dl>
          {cases.length > 0 && <ul className="lv-work-list mt-3">
            {cases.map((item) => <li key={item.handoverId}>
              <span>{item.assetName || 'Tài sản #' + item.assetId}
                {item.beneficiaryName && <small>{item.beneficiaryName}</small>}
                {role !== 'Owner' && Number.isFinite(item.allocationPercentage) && (
                  <small>Tỷ lệ phân bổ {allocationFormat.format(item.allocationPercentage)}%</small>
                )}
              </span>
              <Badge status={item.status} />
            </li>)}
          </ul>}
        </section>
        <section className="lv-work-panel">
          <h2>Tài liệu hồ sơ</h2>
          <Documents items={documents} path={path + '/documents'} sealed={role === 'Owner'} />
        </section>
        {(ownerCanAct || executorCanAct || legalCanAct || action.notice || action.error) && <section className="lv-work-panel">
          <h2>Xử lý hồ sơ</h2>
          <Feedback action={action} />
          {ownerCanAct && <OwnerActions path={path} status={status} action={action} />}
          {executorCanAct && <ExecutorActions path={path} request={request} action={action} />}
          {legalCanAct && <LegalActions path={path} action={action} />}
        </section>}
        {role !== 'Owner' && <HandoverReviewContext key={status + ':' + documents.length} role={role} path={path} requestId={requestId} request={request} />}
      </div>
    </Page>
  )
}

export default function HandoverDetailPage({ role }) {
  const { requestId } = useParams()
  const portal = PORTALS[role]
  const path = portal.api + '/' + requestId
  const query = useApiData(path)
  return <DataState query={query}>{(data) => (
    <HandoverContents key={role + ':' + requestId} request={data.request ?? data} verification={data.verification} {...{ portal, role, path, query }} />
  )}</DataState>
}
