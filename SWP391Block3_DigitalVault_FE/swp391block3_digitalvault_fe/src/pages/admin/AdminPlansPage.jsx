import { useState } from 'react'
import { del, post, put } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, Feedback, Field, Page } from '../../components/workspace/WorkspaceUi'
import { money, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'

const PATH = '/admin/subscription-plans'

function PlanForm({ plan, action, onCancel }) {
  return (
    <ActionForm label={plan ? 'Lưu gói dịch vụ' : 'Tạo gói dịch vụ'} busy={action.busy} onSubmit={(form) => {
      const input = {
        planName: form.get('name').trim(),
        maxVaults: Number(form.get('vaults')),
        maxStorageBytes: Number(form.get('storage')),
        price: Number(form.get('price')),
        durationDays: Number(form.get('days')),
        isActive: form.has('active'),
      }
      return action.run(
        () => plan ? put(PATH + '/' + plan.planId, input) : post(PATH, input),
        plan ? 'Đã lưu gói dịch vụ.' : 'Đã tạo gói dịch vụ.',
      )
    }}>
      <Field label="Tên gói" name="name" defaultValue={plan?.planName} required maxLength={100} />
      <Field label="Số két tối đa" name="vaults" type="number" defaultValue={plan?.maxVaults} required min="1" max="100000" />
      <Field label="Dung lượng tối đa (byte)" name="storage" type="number" defaultValue={plan?.maxStorageBytes} required min="1" max={Number.MAX_SAFE_INTEGER} />
      <Field label="Giá (VND)" name="price" type="number" defaultValue={plan?.price} required min="0" max="1000000000" />
      <Field label="Thời hạn (ngày)" name="days" type="number" defaultValue={plan?.durationDays ?? 30} required min="1" max="3650" />
      <label className="lv-work-choice"><input type="checkbox" name="active" defaultChecked={plan?.isActive ?? true} /> Mở bán</label>
      <button type="button" className="lv-btn lv-ghost me-2" onClick={onCancel}>Hủy</button>
    </ActionForm>
  )
}

export default function AdminPlansPage() {
  const [editor, setEditor] = useState(null)
  const query = useApiData(PATH)
  const action = useWorkspaceAction(() => {
    setEditor(null)
    query.reload()
  })
  return (
    <Page kicker="Quản trị" title="Quản lý gói dịch vụ" controls={<button type="button" className="lv-btn lv-gold" disabled={action.busy} onClick={() => setEditor('new')}>Tạo gói</button>}>
      <Feedback action={action} />
      <div className="lv-work-stack">
        {editor === 'new' && <section className="lv-work-panel">
          <h2>Gói mới</h2>
          <PlanForm action={action} onCancel={() => setEditor(null)} />
        </section>}
        <section className="lv-work-panel">
          <DataState query={query}>{(plans) => plans.length ? (
            <ul className="lv-work-list">
              {plans.map((plan) => <li key={plan.planId}>
                <span><strong>{plan.planName}</strong><small>{money(plan.price)} · {plan.activeUsersCount} người đang sử dụng</small></span>
                <Badge status={plan.isActive ? 'Active' : 'Disabled'} />
                <div className="lv-actions lv-work-actions">
                  <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => setEditor(plan.planId)}>Sửa gói</button>
                  {plan.isActive && <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                    if (window.confirm('Dừng bán gói ' + plan.planName + '?')) {
                      action.run(() => del(PATH + '/' + plan.planId), 'Đã dừng bán gói.')
                    }
                  }}>Dừng bán</button>}
                </div>
                {editor === plan.planId && <div className="w-100">
                  <PlanForm key={plan.planId} plan={plan} action={action} onCancel={() => setEditor(null)} />
                </div>}
              </li>)}
            </ul>
          ) : <p className="lv-empty">Chưa có gói dịch vụ.</p>}</DataState>
        </section>
      </div>
    </Page>
  )
}
