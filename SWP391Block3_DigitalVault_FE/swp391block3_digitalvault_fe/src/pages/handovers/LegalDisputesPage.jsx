import { useCallback, useState } from 'react'
import { get, post } from '../../api/workspaceApi'
import { ActionForm, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import { relationshipLabel } from '../owner/relationships'
import { disputeStatuses, disputeStatusLabel } from './disputeStatus'

const PATH = '/legal/disputes'

const person = (name, relationship, tier) => `${name} · ${relationshipLabel(relationship)} · Bậc ${tier}`

// Người thẩm định xử lý khiếu nại; bậc quan hệ chỉ để tham khảo, chỉ định của chủ tài sản vẫn quyết định
export default function LegalDisputesPage() {
  const [status, setStatus] = useState('')
  const query = useWorkspaceData(useCallback(() => get(PATH, status ? { status } : undefined), [status]))
  const action = useWorkspaceAction(query.reload)

  return (
    <Page kicker="Người thẩm định" title="Khiếu nại">
      <Field label="Trạng thái khiếu nại" as="select" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Tất cả</option>
        {disputeStatuses.map((value) => <option key={value} value={value}>{disputeStatusLabel(value)}</option>)}
      </Field>
      <Feedback action={action} />
      <DataState query={query}>{(items) => (items.length ? items.map((item) => (
        <article className="lv-work-panel" key={item.disputeId}>
          <h2>{item.assetName}</h2>
          <p>{disputeStatusLabel(item.status)} · Hạn xử lý {formatDate(item.dueAt)}</p>
          <p>Người khiếu nại: {person(item.raisedByName, item.relationship, item.tier)}</p>
          <p>{item.reason}</p>
          <h3>Người đồng sở hữu</h3>
          <ul>
            {[...item.coOwners].sort((a, b) => a.tier - b.tier).map((owner, index) => (
              <li key={index}>{person(owner.fullName, owner.relationship, owner.tier)}</li>
            ))}
          </ul>
          {item.status === 'Open' ? (
            <ActionForm label="Lưu kết luận" busy={action.busy} onSubmit={(form) => action.run(
              () => post(PATH + '/' + item.disputeId + '/resolve', { status: form.get('status'), resolution: form.get('resolution').trim() }),
              'Đã lưu kết luận.',
            )}>
              <p><small>Bậc quan hệ chỉ để tham khảo. Chỉ định của chủ tài sản vẫn là căn cứ chính.</small></p>
              <Field label="Quyết định" as="select" name="status">
                <option value="Resolved">Giải quyết khiếu nại</option>
                <option value="Rejected">Bác bỏ khiếu nại</option>
              </Field>
              <Field label="Nội dung kết luận" as="textarea" name="resolution" rows={3} maxLength={2000} required />
            </ActionForm>
          ) : <p>Kết luận: {item.resolution}</p>}
        </article>
      )) : <p className="lv-empty">Chưa có khiếu nại nào.</p>)}</DataState>
    </Page>
  )
}
