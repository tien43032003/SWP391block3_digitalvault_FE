import { useCallback, useState } from 'react'
import { useParams } from 'react-router-dom'
import { download, fileForm, get, post, put } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, DocumentFields, Feedback, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import AssetFields from './AssetFields'
import { assetInput } from './assetInput'

function AllocationFields({ allocation }) {
  return <Field label="Tỷ lệ phân bổ (%)" name="allocation" type="number" min="0.01" max="100" step="0.01" defaultValue={allocation} required />
}

function AssetAllocations({ path, editable, onChanged }) {
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const query = useApiData(path + '/allocations', page)
  const action = useWorkspaceAction(() => {
    query.reload()
    setEditing(null)
    onChanged()
  })

  return (
    <section className="lv-work-panel">
      <h2>Phân bổ thụ hưởng</h2>
      <Feedback action={action} />
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? <ul className="lv-work-list">
            {items.map((assignment) => {
              const endpoint = path + '/allocations/' + assignment.assignmentId
              return (
                <li key={assignment.assignmentId}>
                  <span>{assignment.fullName}<small>{assignment.allocation}% · <Badge status={assignment.status} /></small></span>
                  {editable && assignment.status === 'Active' && (
                    editing === assignment.assignmentId
                      ? <ActionForm label={'Lưu tỷ lệ cho ' + assignment.fullName} busy={action.busy} onSubmit={(form) => action.run(
                        () => put(endpoint, { allocation: Number(form.get('allocation')) }), 'Đã cập nhật phân bổ.',
                      )}>
                          <AllocationFields allocation={assignment.allocation} />
                          <button type="button" className="lv-btn lv-ghost me-2" onClick={() => setEditing(null)}>Hủy</button>
                        </ActionForm>
                      : <div className="lv-actions lv-work-actions">
                          <button type="button" className="lv-btn lv-ghost" onClick={() => setEditing(assignment.assignmentId)}>Sửa tỷ lệ</button>
                          <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                            if (window.confirm('Thu hồi phân bổ cho ' + assignment.fullName + '?')) {
                              action.run(() => post(endpoint + '/revoke'), 'Đã thu hồi phân bổ.')
                            }
                          }}>Thu hồi</button>
                        </div>
                  )}
                </li>
              )
            })}
          </ul> : <p className="lv-empty">Chưa có người thụ hưởng.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
        </>
      )}</DataState>
      {editable && <ActionForm label="Thêm người thụ hưởng" busy={action.busy} onSubmit={(form) => action.run(
        () => post(path + '/beneficiaries', { email: form.get('email').trim(), allocation: Number(form.get('allocation')) }),
        'Đã thêm người thụ hưởng.',
      )}>
        <Field label="Email tài khoản người thụ hưởng" type="email" name="email" maxLength={150} required />
        <AllocationFields />
      </ActionForm>}
    </section>
  )
}

function AssetDocuments({ path, editable }) {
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
                  <span>{doc.fileName}<small><Badge status={doc.status} /></small></span>
                  <div className="lv-actions lv-work-actions">
                    {doc.status !== 'Revoked' && <button type="button" className="lv-btn lv-ghost" disabled={downloadAction.busy} onClick={() => downloadAction.run(
                      () => download(endpoint + '/content', doc.fileName),
                    )}>Tải xuống</button>}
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
        <DocumentFields signatureRequired />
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

function AssetContents({ asset, vault, query }) {
  const [editing, setEditing] = useState(false)
  const [allocationsVersion, setAllocationsVersion] = useState(0)
  const path = '/owner/assets/' + asset.assetId
  const editable = asset.status === 'Active' && vault.status === 'Active'
  const action = useWorkspaceAction(() => {
    setEditing(false)
    query.reload()
  })
  return (
    <Page kicker={vault.name} title={asset.name} back={{ to: '/owner/vaults/' + vault.vaultId, label: 'Quay lại két' }} controls={<Badge status={asset.status} />}>
      <div className="lv-work-stack">
        <section className="lv-work-panel">
          <h2>Thông tin tài sản</h2>
          <p>{asset.type}{asset.description && ' · ' + asset.description}</p>
          <Feedback action={action} />
          {editable && (editing
            ? <ActionForm label="Lưu thông tin tài sản" busy={action.busy} onSubmit={(form) => action.run(
              () => put(path, assetInput(form)), 'Đã lưu tài sản.',
            )}>
              <AssetFields asset={asset} />
              <button type="button" className="lv-btn lv-ghost me-2" onClick={() => setEditing(false)}>Hủy</button>
            </ActionForm>
            : <div className="lv-actions lv-work-actions">
                <button type="button" className="lv-btn lv-ghost" onClick={() => setEditing(true)}>Sửa tài sản</button>
                <button type="button" className="lv-btn lv-ghost" disabled={action.busy} onClick={() => {
                  if (window.confirm('Thu hồi tài sản ' + asset.name + '?')) action.run(() => post(path + '/revoke'), 'Đã thu hồi tài sản.')
                }}>Thu hồi tài sản</button>
              </div>)}
        </section>
        <div className="lv-work-grid">
          <AssetAllocations path={path} editable={editable} onChanged={() => setAllocationsVersion((value) => value + 1)} />
          <AssetDocuments key={allocationsVersion} path={path} editable={editable} />
        </div>
      </div>
    </Page>
  )
}

export default function AssetDetailPage() {
  const { vaultId, assetId } = useParams()
  const path = '/owner/vaults/' + vaultId
  const vault = useApiData(path)
  const query = useApiData(path + '/assets/' + assetId)
  return <DataState query={vault}>{(info) => (
    <DataState query={query}>{(asset) => <AssetContents key={vaultId + ':' + assetId} asset={asset} vault={info} query={query} />}</DataState>
  )}</DataState>
}
