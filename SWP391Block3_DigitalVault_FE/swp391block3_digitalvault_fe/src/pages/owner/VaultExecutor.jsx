import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { get, getOptional, post, put } from '../../api/workspaceApi'
import { Badge, DataState, Field, Pager } from '../../components/workspace/WorkspaceUi'
import { formatDate, PAGE_SIZE } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'
import { ownerErrorMessage, vietnameseDetail } from './ownerErrors'

function ExecutorProfile({ vaultId, person, busy, current, onConfirm, onBack }) {
  const query = useWorkspaceData(useCallback(
    () => get('/owner/executors/' + person.userId, { vaultId }),
    [person.userId, vaultId],
  ))

  return (
    <div className="lv-work-panel">
      <h3>{person.fullName}</h3>
      <DataState query={query}>{(profile) => (
        <dl className="lv-work-details">
          <div><dt>Trạng thái tài khoản</dt><dd><Badge status={profile.status} /></dd></div>
          <div><dt>Tham gia từ</dt><dd>{formatDate(profile.joinedAt)}</dd></div>
        </dl>
      )}</DataState>
      {current && <p className="mt-3">Lưu phân công này sẽ thay người thi hành hiện tại của kho.</p>}
      <div className="lv-actions lv-work-actions mt-3">
        <button type="button" className="lv-btn lv-gold" disabled={busy || query.loading || !query.data || Boolean(query.error)} onClick={onConfirm}>
          {current ? 'Xác nhận thay người thi hành' : 'Xác nhận phân công'}
        </button>
        <button type="button" className="lv-btn lv-ghost" disabled={busy} onClick={onBack}>Quay lại danh sách</button>
      </div>
    </div>
  )
}

function ExecutorOptions({ vaultId, current, disabled, onSelect }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useWorkspaceData(useCallback(
    () => get('/owner/executors', { vaultId, search: search.trim(), page, pageSize: PAGE_SIZE }),
    [vaultId, search, page],
  ))

  return (
    <div>
      <Field label="Tìm người thi hành theo tên" type="search" value={search} maxLength={100} onChange={(event) => {
        setSearch(event.target.value)
        setPage(1)
      }} />
      <DataState query={query}>{({ items }) => (
        <>
          {items.length ? <ul className="lv-work-list">
            {items.map((person) => <li key={person.userId}>
              <span>{person.fullName}</span>
              {person.userId === current?.executorId ? <small>Đang được phân công</small> : (
                <button className="lv-btn lv-ghost" type="button" disabled={disabled || query.loading} onClick={() => onSelect(person)}>
                  Xem {person.fullName}
                </button>
              )}
            </li>)}
          </ul> : <p className="lv-empty">Không tìm thấy người thi hành phù hợp trên trang này.</p>}
          <Pager page={page} setPage={setPage} count={items.length} loading={query.loading || disabled} />
        </>
      )}</DataState>
    </div>
  )
}

export default function VaultExecutor({ path, vaultId, vaultName, active }) {
  const [step, setStep] = useState('view')
  const [candidate, setCandidate] = useState(null)
  const assigned = useWorkspaceData(useCallback(() => getOptional(path + '/executor'), [path]))
  const action = useWorkspaceAction(() => {
    setStep('view')
    setCandidate(null)
    assigned.reload()
  })
  const busy = action.busy || assigned.loading
  const current = ['Active', 'AutoAssigned'].includes(assigned.data?.status) ? assigned.data : null
  const canChange = active && !assigned.error && !busy
  const error = action.error?.status === 409 && !vietnameseDetail(action.error)
    ? 'Không thay đổi được phân công. Kho có thể đang có hồ sơ bàn giao hoặc dữ liệu vừa thay đổi. Kiểm tra hồ sơ trước khi thử lại.'
    : action.error && ownerErrorMessage(action.error)

  function choose(next) {
    setCandidate(null)
    setStep(next)
  }

  return (
    <section className="lv-work-panel">
      <h2>{vaultName ? 'Phân công cho ' + vaultName : 'Phân công người thi hành'}</h2>
      {error && <p className="lv-alert" role="alert">{error}</p>}
      {action.notice && <p className="lv-notice" role="status">{action.notice}</p>}
      <DataState query={assigned}>{(executor) => (
        <>
          {current ? (
            <dl className="lv-work-details">
              <div><dt>Người thi hành hiện tại</dt><dd>{current.fullName}</dd></div>
              <div><dt>Trạng thái phân công</dt><dd><Badge status={current.status} /></dd></div>
              <div><dt>Ngày phân công</dt><dd>{formatDate(current.assignedAt)}</dd></div>
            </dl>
          ) : (
            <>
              <p>Kho này chưa có người thi hành đang được phân công.</p>
              {executor && <p>Phân công gần nhất: {executor.fullName} <Badge status={executor.status} /></p>}
            </>
          )}
          {!active && <p className="mt-3">Kho đã đóng. Bạn có thể xem lại thông tin phân công.</p>}
          {active && step === 'view' && (
            <div className="lv-actions lv-work-actions mt-3">
              <button type="button" className="lv-btn lv-gold" disabled={!canChange} onClick={() => choose('choose')}>
                {current ? 'Đổi người thi hành' : 'Chọn người thi hành'}
              </button>
              {current && <>
                <button type="button" className="lv-btn lv-ghost" disabled={!canChange} onClick={() => choose('revoke')}>Thu hồi phân công</button>
                <Link className="lv-btn lv-ghost" to={'/owner/handovers?vault=' + vaultId}>Hồ sơ bàn giao</Link>
              </>}
            </div>
          )}
        </>
      )}</DataState>
      {active && step === 'choose' && (
        <div className="mt-4">
          <div className="lv-actions lv-work-actions mb-3">
            <h3 className="mb-0">Chọn người thi hành</h3>
            <button type="button" className="lv-btn lv-ghost ms-auto" disabled={busy} onClick={() => choose('view')}>Đóng danh sách</button>
          </div>
          <div hidden={Boolean(candidate)}>
            <ExecutorOptions vaultId={vaultId} current={current} disabled={!canChange} onSelect={setCandidate} />
          </div>
          {candidate && <ExecutorProfile
            key={candidate.userId}
            vaultId={vaultId}
            person={candidate}
            current={current}
            busy={!canChange}
            onBack={() => setCandidate(null)}
            onConfirm={() => action.run(
              () => put(path + '/executor', { executorId: candidate.userId }), 'Đã lưu phân công.',
            )}
          />}
        </div>
      )}
      {active && step === 'revoke' && current && (
        <div className="lv-confirm mt-3" role="group" aria-label="Xác nhận thu hồi phân công">
          <p>Thu hồi phân công của {current.fullName}? Hồ sơ đang chờ người này tiếp nhận có thể bị hủy.</p>
          <div className="lv-actions lv-work-actions">
            <button type="button" className="lv-btn lv-gold" disabled={!canChange} onClick={() => action.run(
              () => post(path + '/executor/revoke'), 'Đã thu hồi phân công.',
            )}>Xác nhận thu hồi</button>
            <button type="button" className="lv-btn lv-ghost" disabled={busy} onClick={() => choose('view')}>Hủy</button>
          </div>
        </div>
      )}
    </section>
  )
}
