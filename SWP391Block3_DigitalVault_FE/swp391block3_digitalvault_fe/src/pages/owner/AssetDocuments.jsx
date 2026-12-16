import { useCallback, useState } from 'react'
import { fileForm, get, post, requestDelivery } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, DocumentFields, Feedback, Field, Pager } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import { deliveryNotice } from '../../utils/deliveryNotice'

// Giấy tờ của một tài sản: xem, tải lên kèm chữ ký rời, nhận bản zip có mật khẩu qua email, thu hồi
export default function AssetDocuments({ path, editable }) {
  const [page, setPage] = useState(1)
  const query = useApiData(path + '/documents', page)
  const options = useWorkspaceData(useCallback(async () => {
    if (!editable) return []
    const active = []
    const pageSize = 100
    let page = 1
    while (true) {
      const { items } = await get(path + '/allocations', { page, pageSize })
      active.push(...items.filter((item) => item.status === 'Active'))
      if (items.length < pageSize) return active
      page += 1
    }
  }, [path, editable]))
  const action = useWorkspaceAction(query.reload)
  const downloadAction = useWorkspaceAction()

  return (
    <section className="lv-work-panel">
      <h2>Giấy tờ tài sản</h2>
      <Feedback action={action} />
      <Feedback action={downloadAction} />
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? <ul className="lv-work-list">
            {items.map((doc) => {
              const endpoint = path + '/documents/' + doc.documentId
              return (
                <li key={doc.documentId}>
                  <span>{doc.fileName}<small>
                    <Badge status={doc.status} />
                    {doc.isEncrypted && ' · Đã mã hoá'}
                    {typeof doc.signatureValid === 'boolean' && (doc.signatureValid ? ' · Chữ ký hợp lệ' : ' · Chữ ký không hợp lệ')}
                  </small></span>
                  <div className="lv-actions lv-work-actions">
                    {doc.status !== 'Revoked' && <button type="button" className="lv-btn lv-ghost" disabled={downloadAction.busy} onClick={() => downloadAction.run(
                      () => requestDelivery(endpoint + '/content'), deliveryNotice,
                    )}>Gửi về email</button>}
                    {editable && doc.status !== 'Revoked' && <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                      if (window.confirm('Thu hồi tệp ' + doc.fileName + '?')) action.run(() => post(endpoint + '/revoke'), 'Đã thu hồi tệp.')
                    }}>Thu hồi</button>}
                  </div>
                </li>
              )
            })}
          </ul> : <p className="lv-empty">Chưa có giấy tờ.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
        </>
      )}</DataState>
      {editable && <ActionForm label="Tải giấy tờ lên" busy={action.busy} onSubmit={(form) => action.run(
        () => post(path + '/documents', fileForm({
          File: form.get('File'), Signature: form.get('Signature'), BeneficiaryId: form.get('BeneficiaryId'),
        })),
        'Đã tải giấy tờ lên.',
      )}>
        <DocumentFields />
        {options.error && <p role="status">Không tải được danh sách người thụ hưởng. <button className="lv-linkbtn" type="button" onClick={options.reload}>Thử lại</button></p>}
        <Field label="Người thụ hưởng nhận tệp (tùy chọn)" name="BeneficiaryId" as="select">
          <option value="">Dùng chung cho tài sản</option>
          {options.data?.map((item) => (
            <option key={item.beneficiaryId} value={item.beneficiaryId}>{item.fullName}</option>
          ))}
        </Field>
      </ActionForm>}
    </section>
  )
}
