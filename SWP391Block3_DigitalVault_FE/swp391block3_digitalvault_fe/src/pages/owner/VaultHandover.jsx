import { useNavigate } from 'react-router-dom'
import { post } from '../../api/workspaceApi'
import { Feedback } from '../../components/workspace/WorkspaceUi'
import { useWorkspaceAction } from '../../hooks/useWorkspaceData'
import { usesAllocation } from './beneficiaryModel'

// Lập hồ sơ bàn giao cho một két đang hoạt động
export default function VaultHandover({ vaultId }) {
  const navigate = useNavigate()
  const action = useWorkspaceAction((request) => navigate('/owner/handovers/' + request.requestId))
  return (
    <section className="lv-work-panel">
      <h2>Lập hồ sơ bàn giao</h2>
      <p>{usesAllocation()
        ? 'Mỗi tài sản đang hoạt động cần có giấy tờ và tổng tỷ lệ phân bổ đạt 100%.'
        : 'Mỗi tài sản đang hoạt động cần có giấy tờ và ít nhất một người đồng sở hữu.'}</p>
      <Feedback action={action} />
      <button className="lv-btn lv-gold" type="button" disabled={action.busy} onClick={() => action.run(() => post('/owner/vaults/' + vaultId + '/handovers'))}>
        {action.busy ? 'Đang tạo…' : 'Tạo hồ sơ'}
      </button>
    </section>
  )
}
