import { useState } from 'react'
import { post } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, Documents, Feedback, Field, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import { typeLabel, useAssetTypes } from '../owner/assetTypes'

function HandoverChat({ requestId }) {
  const [page, setPage] = useState(1)
  const path = '/handovers/' + requestId + '/messages'
  const query = useApiData(path, page)
  const action = useWorkspaceAction(() => {
    setPage(1)
    query.reload()
  })
  return (
    <section className="lv-work-panel">
      <div className="lv-actions lv-work-actions">
        <h2>Trao đổi hồ sơ</h2>
        <button className="lv-btn lv-ghost ms-auto" type="button" disabled={query.loading} onClick={query.reload}>Tải lại</button>
      </div>
      <Feedback action={action} />
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? <ul className="lv-work-list">
            {items.map((message) => <li key={message.messageId}>
              <span><strong>{message.senderName}</strong><small>{formatDate(message.sentAt)}</small><span className="lv-work-message">{message.content}</span></span>
            </li>)}
          </ul> : <p className="lv-empty">Chưa có tin nhắn.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
        </>
      )}</DataState>
      <ActionForm label="Gửi tin nhắn" busy={action.busy} onSubmit={(form) => action.run(
        () => post(path, { content: form.get('content').trim(), messageType: 'Text' }), 'Đã gửi tin nhắn.',
      )}>
        <Field label="Tin nhắn" as="textarea" name="content" rows={2} maxLength={4000} required />
      </ActionForm>
    </section>
  )
}

function LegalAssets({ path }) {
  const types = useAssetTypes()
  const [page, setPage] = useState(1)
  const query = useApiData(path + '/assets', page)
  return (
    <section className="lv-work-panel">
      <h2>Tài sản cần thẩm định</h2>
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? <div className="lv-work-stack">
            {items.map((asset) => <div key={asset.assetId}>
              <h3>{asset.name}</h3>
              <p>{typeLabel(types, asset.type)}{asset.description ? ' · ' + asset.description : ''}</p>
              <Documents items={asset.documents} sealed />
            </div>)}
          </div> : <p className="lv-empty">Không có tài sản trên trang này.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
        </>
      )}</DataState>
    </section>
  )
}

export default function HandoverReviewContext({ role, path, requestId, request }) {
  const owner = useApiData(path + '/owner-status')
  const history = useApiData(path + '/history')
  const canChat = role === 'LegalVerifier' || request.legalStatus || ['Pending_Legal', 'Approved', 'Additional_Info', 'Rejected', 'In_Progress', 'Completed'].includes(request.status)
  return (
    <>
      <div className="lv-work-grid">
        <section className="lv-work-panel">
          <h2>Tình trạng chủ sở hữu</h2>
          <DataState query={owner}>{(result) => <>
            <Badge status={result.status} />
            <p className="mt-3">Lần xác nhận còn sống gần nhất: {formatDate(result.lastConfirmedAliveAt)}</p>
            {result.verifiedAt && <p>Thẩm định ngày {formatDate(result.verifiedAt)}</p>}
          </>}</DataState>
        </section>
        <section className="lv-work-panel">
          <h2>Lịch sử thẩm định</h2>
          <DataState query={history}>{(items) => items.length ? (
            <ul className="lv-work-list">{items.map((item) => <li key={item.verificationId}>
              <span>{item.verifierName}<small>{formatDate(item.reviewedAt ?? item.submittedAt)}</small>{item.comment && <small>{item.comment}</small>}</span>
              <Badge status={item.status} />
            </li>)}</ul>
          ) : <p className="lv-empty">Chưa có lần thẩm định nào.</p>}</DataState>
        </section>
      </div>
      {role === 'LegalVerifier' && <LegalAssets path={path} />}
      {canChat && <HandoverChat requestId={requestId} />}
    </>
  )
}
