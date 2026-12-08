import { useParams } from 'react-router-dom'
import { DataState, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import './certificate.css'

const integrityLabel = (intact) => {
  if (intact === true) return 'Nguyên vẹn'
  if (intact === false) return 'Đã bị thay đổi'
  return 'Chưa có mã đối chiếu'
}

// Chứng nhận bàn giao: bằng chứng tệp còn nguyên vẹn và ai đã truy cập
export default function HandoverCertificatePage() {
  const { handoverId } = useParams()
  const query = useApiData('/beneficiary/handovers/' + handoverId + '/certificate')

  return (
    <Page kicker="Người thụ hưởng" title="Chứng nhận bàn giao"
      back={{ to: '/beneficiary/handovers/' + handoverId, label: 'Hồ sơ #' + handoverId }}
      controls={<button type="button" className="lv-btn lv-ghost" disabled={!query.data} onClick={() => window.print()}>In chứng nhận</button>}>
      <DataState query={query}>{(data) => (
        <div className="lv-work-panel lv-certificate">
          <h2>{data.assetName}</h2>
          <p>Người nhận: {data.beneficiaryName}</p>
          <p>Hoàn tất bàn giao: {formatDate(data.completedAt)}</p>
          <p>Xác nhận đã nhận: {data.receivedAt ? formatDate(data.receivedAt) : 'Chưa xác nhận'}</p>

          <h3>Mã kiểm chứng tệp (SHA-256)</h3>
          {data.documents.length ? <ul className="lv-work-list">
            {data.documents.map((document, index) => <li key={index}>
              <span>
                <strong>{document.fileName}</strong>
                {document.sha256 && <code className="lv-certificate-hash">{document.sha256}</code>}
              </span>
              <span className={document.intact === false ? 'lv-certificate-broken' : undefined}>{integrityLabel(document.intact)}</span>
            </li>)}
          </ul> : <p className="lv-empty">Hồ sơ không có tệp nào.</p>}

          <h3>Lịch sử truy cập</h3>
          {data.history.length ? <ul className="lv-work-list">
            {data.history.map((entry, index) => <li key={index}>
              <span>
                <strong>{entry.action}</strong>
                <small>{entry.actorName}</small>
              </span>
              <time dateTime={entry.at}>{formatDate(entry.at)}</time>
            </li>)}
          </ul> : <p className="lv-empty">Chưa có lượt truy cập nào.</p>}
        </div>
      )}</DataState>
    </Page>
  )
}
