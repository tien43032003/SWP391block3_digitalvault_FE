import WorkspaceArea from '../../components/workspace/WorkspaceArea'

const LINKS = [
  ['/owner/vaults', 'Két số'],
  ['/owner/handovers', 'Hồ sơ bàn giao'],
  ['/owner/proof-of-life', 'Xác nhận còn sống'],
  ['/owner/notifications', 'Thông báo'],
  ['/owner/plans', 'Gói dịch vụ'],
  ['/owner/activity-log', 'Nhật ký'],
  ['/owner/security', 'Bảo mật'],
]

export default function OwnerArea() {
  return <WorkspaceArea label="Khu vực Chủ sở hữu" links={LINKS} />
}
