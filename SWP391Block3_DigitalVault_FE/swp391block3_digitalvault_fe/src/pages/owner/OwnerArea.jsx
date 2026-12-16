import { Bell, ClipboardList, CreditCard, FolderLock, History, KeyRound, Receipt, Settings, Sprout, UserCog, Users } from 'lucide-react'
import PortalLayout from '../../components/layout/PortalLayout'

const GROUPS = [
  [
    'KHO TÀI SẢN SỐ',
    [
      ['Danh mục tài sản số', FolderLock, '/owner/assets'],
      ['Người thụ hưởng', Users, '/owner/beneficiaries'],
      ['Người thi hành (Executor)', UserCog, '/owner/executor'],
      ['Hồ sơ bàn giao', ClipboardList, '/owner/handovers'],
      ['Gói dịch vụ', CreditCard, '/owner/plans'],
      ['Giao dịch', Receipt, '/owner/transactions'],
    ],
  ],
  [
    'GIÁM SÁT & BẢO MẬT',
    [
      ['Thông báo', Bell, '/owner/notifications'],
      ['Vườn ký ức', Sprout, '/owner/proof-of-life'],
      ['Nhật ký hoạt động', History, '/owner/activity-log'],
      ['Cài đặt bảo mật', Settings, '/owner/security'],
      ['Khóa ký số', KeyRound, '/owner/signing-key'],
    ],
  ],
]

export default function OwnerArea() {
  return <PortalLayout role="Owner" label="Chủ sở hữu" portalName="VAULT OWNER PORTAL" groups={GROUPS} requireSigning />
}
