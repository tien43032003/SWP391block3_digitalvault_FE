import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { get, post } from '../../api/workspaceApi'
import { Feedback } from '../../components/workspace/WorkspaceUi'
import { loadAllPages } from '../../components/workspace/workspaceData'
import { useWorkspaceAction, useWorkspaceData } from '../../hooks/useWorkspaceData'

// Mỗi tài sản đang hoạt động phải có giấy tờ và người đồng sở hữu, giống điều kiện BE kiểm khi lập hồ sơ
async function findIncomplete(vaultId) {
  const assets = (await loadAllPages(({ page, pageSize }) => ownerApi.listAssets({ vaultId, page, pageSize })))
    .filter((asset) => asset.status === 'Active')
  const incomplete = []
  for (const asset of assets) {
    const [documents, owners] = await Promise.all([
      get('/owner/assets/' + asset.assetId + '/documents', { page: 1, pageSize: 100 }),
      ownerApi.listAllocations(asset.assetId),
    ])
    const missing = []
    if (!documents.items.some((doc) => doc.status === 'Active')) missing.push('thiếu giấy tờ')
    if (!owners.items.some((person) => person.status === 'Active')) missing.push('chưa có người thụ hưởng')
    if (missing.length) incomplete.push({ assetId: asset.assetId, text: `"${asset.name}" ${missing.join(', ')}` })
  }
  return { count: assets.length, incomplete }
}

// Lập hồ sơ bàn giao cho cả một két đang hoạt động (không chọn từng tài sản)
export default function VaultHandover({ vaultId }) {
  const navigate = useNavigate()
  const action = useWorkspaceAction((request) => navigate('/owner/handovers/' + request.requestId))
  const readiness = useWorkspaceData(useCallback(() => findIncomplete(vaultId), [vaultId]))
  const { data } = readiness
  // Chưa kiểm tra xong hoặc kiểm tra lỗi thì vẫn cho bấm: BE kiểm lại khi tạo hồ sơ
  const blocked = Boolean(data) && (data.count === 0 || data.incomplete.length > 0)

  return (
    <section className="lv-work-panel">
      <h2>Lập hồ sơ bàn giao</h2>
      <p>Hồ sơ lấy cả két: mọi tài sản đang hoạt động cần có giấy tờ và ít nhất một người đồng sở hữu.</p>
      {readiness.error && <p role="status">Không kiểm tra trước được các tài sản của két. Hệ thống sẽ kiểm tra lại khi bạn tạo hồ sơ.</p>}
      {data?.count === 0 && <p className="lv-alert" role="alert">Két này chưa có tài sản nào đang hoạt động.</p>}
      {data?.incomplete.length > 0 && (
        <div className="lv-alert" role="alert">
          <p>Chưa tạo được hồ sơ vì các tài sản sau chưa đủ điều kiện:</p>
          <ul>{data.incomplete.map((item) => <li key={item.assetId}>{item.text}</li>)}</ul>
        </div>
      )}
      <Feedback action={action} />
      <button className="lv-btn lv-gold" type="button" disabled={action.busy || blocked} onClick={() => action.run(() => post('/owner/vaults/' + vaultId + '/handovers'))}>
        {action.busy ? 'Đang tạo…' : 'Tạo hồ sơ'}
      </button>
    </section>
  )
}
