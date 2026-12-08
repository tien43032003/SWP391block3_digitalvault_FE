import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getOptional, post } from '../../api/workspaceApi'
import { ActionForm, Badge, DataState, DocumentFields, Documents, Feedback, Field, Page, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import { typeLabel, useAssetTypes } from '../owner/assetTypes'

const HANDOVERS = '/beneficiary/handovers'
const ASSETS = '/beneficiary/assets'

export function BeneficiaryListPage({ assets = false }) {
  return <BeneficiaryList key={assets ? 'assets' : 'handovers'} assets={assets} />
}

function BeneficiaryList({ assets }) {
  const [page, setPage] = useState(1)
  const query = useApiData(assets ? ASSETS : HANDOVERS, page)
  return (
    <Page kicker="Người thụ hưởng" title={assets ? 'Tài sản thụ hưởng' : 'Hồ sơ thụ hưởng'}>
      <div className="lv-work-panel">
        <DataState query={query}>{({ items }) => (
          <>
            {items.length ? <ul className="lv-work-list">
              {items.map((item) => <li key={item.handoverId}>
                {assets ? (
                  <span>
                    <Link className="lv-work-link" to={String(item.asset.assetId)}>{item.asset.name}</Link>
                    <small>Đồng sở hữu</small>
                  </span>
                ) : (
                  <span>
                    <Link className="lv-work-link" to={String(item.handoverId)}>{item.assetName || 'Tài sản #' + item.assetId}</Link>
                    <small>Hồ sơ #{item.handoverId}</small>
                  </span>
                )}
                <Badge status={item.status} />
              </li>)}
            </ul> : <p className="lv-empty">Chưa có dữ liệu thụ hưởng trên trang này.</p>}
            <Pager page={page} setPage={setPage} count={items.length} loading={query.loading} />
          </>
        )}</DataState>
      </div>
    </Page>
  )
}

export function InheritedAssetPage() {
  const types = useAssetTypes()
  const { assetId } = useParams()
  const path = ASSETS + '/' + assetId
  const query = useApiData(path)
  return <DataState query={query}>{({ asset, handoverId }) => (
    <Page kicker="Tài sản thụ hưởng" title={asset.name} back={{ to: ASSETS, label: 'Danh sách tài sản' }}>
      <div className="lv-work-panel">
        <h2>Thông tin tài sản</h2>
        <p>{typeLabel(types, asset.type)}</p>
        {asset.description && <p>{asset.description}</p>}
        <Link className="lv-work-link" to={HANDOVERS + '/' + handoverId}>Xem hồ sơ thụ hưởng</Link>
        <h3 className="mt-4">Giấy tờ</h3>
        <Documents items={asset.documents} path={path + '/documents'} />
      </div>
    </Page>
  )}</DataState>
}

function BeneficiaryReceipt({ path, status, loading, reload }) {
  const query = useWorkspaceData(useCallback(() => getOptional(path + '/receipt'), [path]))
  const action = useWorkspaceAction(() => {
    query.reload()
    reload()
  })
  return (
    <section className="lv-work-panel">
      <h2>Biên nhận</h2>
      <Feedback action={action} />
      <DataState query={query}>{(receipt) => {
        if (receipt) return <><Badge status={receipt.status} /><p className="mt-3">Xác nhận lúc {formatDate(receipt.confirmedAt)}</p>{receipt.note && <p>{receipt.note}</p>}</>
        if (status !== 'Completed') return <p>Bạn có thể xác nhận sau khi người thi hành hoàn tất bàn giao.</p>
        return (
          <ActionForm label="Xác nhận đã nhận tài sản" busy={action.busy || query.loading || loading} onSubmit={(form) => action.run(
            () => post(path + '/receipt', form), 'Đã xác nhận nhận tài sản.',
          )}>
            <DocumentFields fileLabel="Tệp biên nhận" signatureRequired />
            <Field label="Ghi chú (tùy chọn)" as="textarea" name="Note" rows={2} maxLength={2000} />
          </ActionForm>
        )
      }}</DataState>
    </section>
  )
}

export function BeneficiaryHandoverPage() {
  const { handoverId } = useParams()
  const path = HANDOVERS + '/' + handoverId
  const query = useApiData(path)
  const documents = useApiData(path + '/documents')

  return <DataState query={query}>{(item) => (
    <Page kicker="Người thụ hưởng" title={item.assetName || 'Hồ sơ #' + handoverId} back={{ to: HANDOVERS, label: 'Danh sách hồ sơ' }} controls={<Badge status={item.status} />}>
      <div className="lv-work-grid">
        <section className="lv-work-panel">
          <h2>Tài liệu bàn giao</h2>
          <Link className="lv-work-link" to={ASSETS + '/' + item.assetId}>Xem tài sản</Link>
          <p><Link className="lv-work-link" to="disputes">Khiếu nại</Link></p>
          {item.status === 'Completed' && <p><Link className="lv-work-link" to="certificate">Xem chứng nhận bàn giao</Link></p>}
          <DataState query={documents}>{(items) => <Documents items={items} path={path + '/documents'} />}</DataState>
        </section>
        <BeneficiaryReceipt key={handoverId} path={path} status={item.status} loading={query.loading} reload={() => {
          query.reload()
          documents.reload()
        }} />
      </div>
    </Page>
  )}</DataState>
}
