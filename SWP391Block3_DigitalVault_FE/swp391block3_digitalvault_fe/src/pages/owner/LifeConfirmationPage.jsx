import { useEffect, useState } from 'react'
import { post } from '../../api/workspaceApi'
import { DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import BananaTree from './BananaTree'
import { gardenState } from './garden'

const PATH = '/owner/life-confirmation'
const STEP_MS = 900
const POUR_MS = 2000
const LAST_STAGE = 4

function message({ stage, wilted, dead }) {
  if (dead) return 'Cây đã chết vì quá lâu không được tưới. Tưới cây ngay để hồi sinh.'
  if (wilted) return 'Cây đang héo, tưới ngay nhé!'
  return stage === 0 ? 'Gieo mầm đầu tiên cho khu vườn của bạn.' : 'Cây của bạn đang xanh tốt.'
}

// Cây chuối kèm nút xem trước quá trình lớn lên từ hạt giống đến trổ buồng (chỉ là hoạt cảnh, không điểm danh)
function Garden({ data, busy, loading, onWater }) {
  const [replay, setReplay] = useState(null)
  const [pouring, setPouring] = useState(false)
  const real = gardenState(data)
  const shown = replay === null ? real : { stage: replay, wilted: false }

  useEffect(() => {
    if (replay === null) return undefined
    const timer = setTimeout(() => setReplay(replay < LAST_STAGE ? replay + 1 : null), replay < LAST_STAGE ? STEP_MS : STEP_MS * 2)
    return () => clearTimeout(timer)
  }, [replay])

  useEffect(() => {
    if (!pouring) return undefined
    const timer = setTimeout(() => setPouring(false), POUR_MS)
    return () => clearTimeout(timer)
  }, [pouring])

  const water = () => {
    setReplay(null)
    setPouring(true)
    onWater()
  }

  return (
    <div className="lv-garden">
      <BananaTree stage={shown.stage} wilted={shown.wilted} dead={shown.dead} watering={busy || pouring || replay !== null} />
      <p aria-live="polite"><strong>{replay === null ? message(real) : 'Đang xem quá trình lớn lên…'}</strong></p>
      {data.lastConfirmedAliveAt && <p>Lần tưới gần nhất: {formatDate(data.lastConfirmedAliveAt)}</p>}
      {data.nextDueAt && <p>Tưới tiếp trước: {formatDate(data.nextDueAt)}</p>}
      {data.totalCheckIns != null && <p>Số lần đã tưới: {data.totalCheckIns}</p>}
      <div className="lv-garden-actions">
        <button className="lv-btn lv-gold" type="button" disabled={busy || loading} onClick={water}>Tưới cây</button>
        <button className="lv-btn lv-ghost" type="button" disabled={replay !== null} onClick={() => setReplay(0)}>Xem quá trình lớn lên</button>
      </div>
      <p><small>Tưới cây đều đặn để hệ thống biết bạn vẫn ổn. Nếu bỏ lỡ quá thời gian ân hạn, quy trình bàn giao tài sản có thể được khởi động.</small></p>
    </div>
  )
}

// Vườn ký ức: mỗi lần tưới cây là một lần điểm danh
export default function LifeConfirmationPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)
  return (
    <Page kicker="Chủ sở hữu" title="Vườn ký ức">
      <section className="lv-work-panel">
        <Feedback action={action} />
        <DataState query={query}>{(data) => (
          <Garden data={data} busy={action.busy} loading={query.loading} onWater={() => action.run(() => post(PATH), 'Cây đã được tưới. Hẹn gặp lại bạn!')} />
        )}</DataState>
      </section>
    </Page>
  )
}
