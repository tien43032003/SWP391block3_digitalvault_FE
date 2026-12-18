import { Bell, ClipboardCheck, ClipboardList, CreditCard, FolderLock, History, KeyRound, LayoutDashboard, Package, Receipt, Scale, Settings, ShieldCheck, Tags, Users } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import PortalLayout from './components/layout/PortalLayout'
import PublicLayout from './components/layout/PublicLayout'
import AdminPlansPage from './pages/admin/AdminPlansPage'
import AdminSecurityPage from './pages/admin/AdminSecurityPage'
import AdminAssetTypesPage from './pages/admin/AdminAssetTypesPage'
import AdminSettingsPage from './pages/admin/AdminSettingsPage'
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import GoogleCallbackPage from './pages/auth/GoogleCallbackPage'
import GoogleOtpPage from './pages/auth/GoogleOtpPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import RegisterVerifyPage from './pages/auth/RegisterVerifyPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import TwoFactorPage from './pages/auth/TwoFactorPage'
import BeneficiaryGate from './pages/beneficiary/BeneficiaryGate'
import { BeneficiaryHandoverPage, BeneficiaryListPage, InheritedAssetPage } from './pages/beneficiary/BeneficiaryPages'
import HandoverCertificatePage from './pages/beneficiary/HandoverCertificatePage'
import BeneficiaryDisputePage from './pages/beneficiary/BeneficiaryDisputePage'
import ForbiddenPage from './pages/errors/ForbiddenPage'
import ExecutorAssignmentsPage from './pages/handovers/ExecutorAssignmentsPage'
import HandoverDetailPage from './pages/handovers/HandoverDetailPage'
import HandoverListPage from './pages/handovers/HandoverListPage'
import LegalDisputesPage from './pages/handovers/LegalDisputesPage'
import LandingPage from './pages/landing/LandingPage'
import AssetCatalogPage from './pages/owner/AssetCatalogPage'
import AssetDetailPage from './pages/owner/AssetDetailPage'
import BeneficiariesPage from './pages/owner/BeneficiariesPage'
import LifeConfirmationPage from './pages/owner/LifeConfirmationPage'
import OwnerAccountPage from './pages/owner/OwnerAccountPage'
import OwnerArea from './pages/owner/OwnerArea'
import CreateHandover from './pages/owner/CreateHandover'
import ExecutorPage from './pages/owner/ExecutorPage'
import PaymentReturnPage from './pages/payment/PaymentReturnPage'
import PlansPage from './pages/payment/PlansPage'
import TransactionsPage from './pages/payment/TransactionsPage'
import ActivityPage from './pages/workspace/ActivityPage'
import NotificationsPage from './pages/workspace/NotificationsPage'
import SigningKeyPage from './pages/account/SigningKeyPage'

const EXECUTOR_GROUPS = [
  ['HỒ SƠ BÀN GIAO', [
    ['Hồ sơ được giao', ClipboardList, '/executor/handovers'],
    ['Tổng quan hồ sơ', LayoutDashboard, '/executor/overview'],
    ['Két được phân công', FolderLock, '/executor/assignments'],
  ]],
  ['GIÁM SÁT & BẢO MẬT', [
    ['Thông báo', Bell, '/executor/notifications'],
    ['Khóa ký số', KeyRound, '/executor/signing-key'],
  ]],
]
const VERIFIER_GROUPS = [
  ['THẨM ĐỊNH HỒ SƠ', [
    ['Hồ sơ thẩm định', ClipboardCheck, '/verifier/handovers'],
    ['Khiếu nại', Scale, '/verifier/disputes'],
  ]],
  ['GIÁM SÁT & BẢO MẬT', [
    ['Thông báo', Bell, '/verifier/notifications'],
    ['Khóa ký số', KeyRound, '/verifier/signing-key'],
  ]],
]
const BENEFICIARY_GROUPS = [
  ['DI SẢN THỤ HƯỞNG', [
    ['Hồ sơ thụ hưởng', ClipboardList, '/beneficiary/handovers'],
    ['Tài sản', FolderLock, '/beneficiary/assets'],
  ]],
  ['GIÁM SÁT & BẢO MẬT', [
    ['Thông báo', Bell, '/beneficiary/notifications'],
    ['Khóa ký số', KeyRound, '/beneficiary/signing-key'],
  ]],
]
const ADMIN_GROUPS = [
  ['QUẢN TRỊ HỆ THỐNG', [
    ['Người dùng', Users, '/admin/users'],
    ['Hồ sơ bàn giao', ClipboardList, '/admin/handovers'],
    ['Loại tài sản', Tags, '/admin/asset-types'],
    ['Cấu hình', Settings, '/admin/settings'],
  ]],
  ['GÓI & THANH TOÁN', [
    ['Gói dịch vụ', Package, '/admin/plans'],
    ['Đăng ký gói', CreditCard, '/admin/subscriptions'],
    ['Giao dịch', Receipt, '/admin/transactions'],
  ]],
  ['GIÁM SÁT & BẢO MẬT', [
    ['Nhật ký hệ thống', History, '/admin/audit-logs'],
    ['An ninh', ShieldCheck, '/admin/security'],
  ]],
]

export default function App() {
  return (
    <Routes>
      {/* Các cổng theo vai trò dùng khung sidebar riêng */}
      <Route path="/owner" element={<ProtectedRoute allowedRoles={['Owner']}><OwnerArea /></ProtectedRoute>}>
        <Route index element={<Navigate to="assets" replace />} />
        {/* Đường dẫn két cũ chuyển về trang danh mục */}
        <Route path="vaults/*" element={<Navigate to="/owner/assets" replace />} />
        <Route path="assets" element={<AssetCatalogPage />} />
        <Route path="assets/:assetId" element={<AssetDetailPage />} />
        <Route path="executor" element={<ExecutorPage />} />
        <Route path="beneficiaries" element={<BeneficiariesPage />} />
        <Route path="handovers" element={<><HandoverListPage title="Hồ sơ bàn giao" kicker="Chủ sở hữu" path="/owner/handovers" detailBase="/owner/handovers" filter /><CreateHandover /></>} />
        <Route path="handovers/:requestId" element={<HandoverDetailPage role="Owner" />} />
        <Route path="proof-of-life" element={<LifeConfirmationPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="activity-log" element={<ActivityPage />} />
        <Route path="security" element={<OwnerAccountPage />} />
        <Route path="signing-key" element={<SigningKeyPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
      </Route>

      <Route path="/executor" element={<ProtectedRoute allowedRoles={['Executor']}>
        <PortalLayout role="Executor" label="Người thi hành" portalName="NGƯỜI THI HÀNH" groups={EXECUTOR_GROUPS} requireSigning />
      </ProtectedRoute>}>
        <Route index element={<Navigate to="handovers" replace />} />
        <Route path="handovers" element={<HandoverListPage title="Hồ sơ được giao" kicker="Người thi hành" path="/executor/handovers" detailBase="/executor/handovers" />} />
        <Route path="handovers/:requestId" element={<HandoverDetailPage role="Executor" />} />
        <Route path="overview" element={<HandoverListPage key="executor-overview" title="Tổng quan hồ sơ" kicker="Người thi hành" path="/executor/handovers/overview" detailBase="/executor/handovers" filter executorOverview />} />
        <Route path="assignments" element={<ExecutorAssignmentsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="signing-key" element={<SigningKeyPage />} />
      </Route>

      <Route path="/verifier" element={<ProtectedRoute allowedRoles={['LegalVerifier']}>
        <PortalLayout role="LegalVerifier" label="Người thẩm định" portalName="NGƯỜI THẨM ĐỊNH" groups={VERIFIER_GROUPS} requireSigning />
      </ProtectedRoute>}>
        <Route index element={<Navigate to="handovers" replace />} />
        <Route path="handovers" element={<HandoverListPage title="Hồ sơ thẩm định" kicker="Người thẩm định" path="/legal/handovers" detailBase="/verifier/handovers" filter legalOnly />} />
        <Route path="handovers/:requestId" element={<HandoverDetailPage role="LegalVerifier" />} />
        <Route path="disputes" element={<LegalDisputesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="signing-key" element={<SigningKeyPage />} />
      </Route>

      <Route path="/beneficiary" element={<ProtectedRoute allowedRoles={['Beneficiary']}>
        <PortalLayout role="Beneficiary" label="Người thụ hưởng" portalName="NGƯỜI THỤ HƯỞNG" groups={BENEFICIARY_GROUPS} requireSigning />
      </ProtectedRoute>}>
        <Route index element={<Navigate to="handovers" replace />} />
        <Route element={<BeneficiaryGate />}>
          <Route path="handovers" element={<BeneficiaryListPage />} />
          <Route path="handovers/:handoverId" element={<BeneficiaryHandoverPage />} />
          <Route path="handovers/:handoverId/certificate" element={<HandoverCertificatePage />} />
          <Route path="handovers/:handoverId/disputes" element={<BeneficiaryDisputePage />} />
          <Route path="assets" element={<BeneficiaryListPage assets />} />
          <Route path="assets/:assetId" element={<InheritedAssetPage />} />
        </Route>
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="signing-key" element={<SigningKeyPage />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login/2fa" element={<TwoFactorPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/verify" element={<RegisterVerifyPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/forgot-password/reset" element={<ResetPasswordPage />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="/auth/google/otp" element={<GoogleOtpPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="/payment/vnpay-return" element={<PaymentReturnPage />} />
        <Route path="/payment-result" element={<PaymentReturnPage />} />

        <Route path="/admin" element={<ProtectedRoute allowedRoles={['Admin']}>
          <PortalLayout role="Admin" label="Quản trị" portalName="QUẢN TRỊ HỆ THỐNG" groups={ADMIN_GROUPS} />
        </ProtectedRoute>}>
          <Route index element={<Navigate to="users" replace />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="handovers" element={<HandoverListPage title="Hồ sơ bàn giao" kicker="Quản trị" path="/admin/handovers" filter />} />
          <Route path="asset-types" element={<AdminAssetTypesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="plans" element={<AdminPlansPage />} />
          <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
          <Route path="transactions" element={<TransactionsPage admin />} />
          <Route path="security" element={<AdminSecurityPage />} />
          <Route path="audit-logs" element={<ActivityPage admin />} />
        </Route>
        <Route path="*" element={<p className="lv-wrap lv-notfound">Không tìm thấy trang.</p>} />
      </Route>
    </Routes>
  )
}
