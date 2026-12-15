import { useEffect, useState } from 'react'
import { post } from '../../api/workspaceApi'
import { DataState, Feedback, Page } from '../../components/workspace/WorkspaceUi'
import { formatDate, useApiData } from '../../components/workspace/workspaceData'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import BananaTree from './BananaTree'
import { FRAMES, gardenState, NEXT_STAGE_AT } from './garden'
import GardenScene from './GardenScene'
import GrowthFrames from './GrowthFrames'

const PATH = '/owner/life-confirmation'
const STEP_MS = 900
const POUR_MS = 2000
const LAST_STAGE = 4

function message({ stage, wilted, dead }) {
  if (dead) return 'Cây đã chết vì quá lâu không được tưới. Tưới cây ngay để hồi sinh.'
  if (wilted) return 'Cây đang héo, tưới ngay nhé!'
  return stage === 0 ? 'Gieo mầm đầu tiên cho khu vườn của bạn.' : 'Cây của bạn đang xanh tốt.'
}

// Số lần tưới còn thiếu và thanh tiến độ. BE chưa trả totalCheckIns thì không hiện
function Progress({ total, stage }) {
  if (total == null) return null
  const goal = NEXT_STAGE_AT.at(-1)
  const next = NEXT_STAGE_AT[stage]
  return (
    <>
      <div className="lv-progress" role="progressbar" aria-label="Tiến độ đến khi trổ buồng" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(total, goal)}>
        <i style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} />
      </div>
      <p>{next && total < next ? `Còn ${next - total} lần tưới nữa đến giai đoạn “${FRAMES[stage + 1].name}”.` : 'Cây đã trổ buồng.'}</p>
    </>
  )
}

// Khu vườn: cây thật của người dùng, nút xem lại quá trình lớn lên và các khung giai đoạn (xem thử, không điểm danh)
function Garden({ data, busy, loading, onWater }) {
  const [replay, setReplay] = useState(null)
  const [picked, setPicked] = useState(null)
  const [pouring, setPouring] = useState(false)
  const real = gardenState(data)
  const preview = picked === null ? null : FRAMES[picked]
  const shown = preview ?? (replay === null ? real : { stage: replay })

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
    setPicked(null)
    setPouring(true)
    onWater()
  }
  const startReplay = () => {
    setPicked(null)
    setReplay(0)
  }
  const select = (index) => {
    setReplay(null)
    setPicked(index)
  }
  const status = preview ? `Đang xem trước: ${preview.name}` : replay === null ? message(real) : 'Đang xem quá trình lớn lên…'
  const currentFrame = real.dead ? 6 : real.wilted ? 5 : real.stage

  return (
    <>
      <section className="lv-garden">
        <BananaTree className="lv-garden-scene" viewBox="0 -40 400 400" scenery={<GardenScene />}
          stage={shown.stage} wilted={shown.wilted} dead={shown.dead} watering={busy || pouring || replay !== null} />
        <div className="lv-garden-info">
          <p aria-live="polite"><strong>{status}</strong></p>
          <Progress total={data.totalCheckIns} stage={real.stage} />
          {data.lastConfirmedAliveAt && <p>Lần tưới gần nhất: {formatDate(data.lastConfirmedAliveAt)}</p>}
          {data.nextDueAt && <p>Tưới tiếp trước: {formatDate(data.nextDueAt)}</p>}
          {data.totalCheckIns != null && <p>Số lần đã tưới: {data.totalCheckIns}</p>}
        </div>
        <div className="lv-garden-actions">
          {preview && <button className="lv-btn lv-ghost" type="button" onClick={() => setPicked(null)}>Quay lại cây của bạn</button>}
          <button className="lv-btn lv-gold" type="button" disabled={busy || loading} onClick={water}>Tưới cây</button>
          <button className="lv-btn lv-ghost" type="button" disabled={replay !== null} onClick={startReplay}>Xem quá trình lớn lên</button>
        </div>
      </section>
      <p className="lv-garden-note"><small>Tưới cây đều đặn để hệ thống biết bạn vẫn ổn. Nếu bỏ lỡ quá thời gian ân hạn, quy trình bàn giao tài sản có thể được khởi động.</small></p>
      <GrowthFrames selected={picked} current={currentFrame} onSelect={select} />
    </>
  )
}

// Vườn ký ức: mỗi lần tưới cây là một lần điểm danh
export default function LifeConfirmationPage() {
  const query = useApiData(PATH)
  const action = useWorkspaceAction(query.reload)
  return (
    <Page kicker="Chủ sở hữu" title="Vườn ký ức">
      <Feedback action={action} />
      <DataState query={query}>{(data) => (
        <Garden data={data} busy={action.busy} loading={query.loading} onWater={() => action.run(() => post(PATH), 'Cây đã được tưới. Hẹn gặp lại bạn!')} />
      )}</DataState>
    </Page>
  )
}
