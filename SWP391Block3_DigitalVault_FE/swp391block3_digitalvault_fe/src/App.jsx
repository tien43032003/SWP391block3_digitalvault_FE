import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import PublicLayout from './components/layout/PublicLayout'
import WorkspaceArea from './components/workspace/WorkspaceArea'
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

const EXECUTOR_LINKS = [
  ['/executor/handovers', 'Hồ sơ được giao'],
  ['/executor/overview', 'Tổng quan hồ sơ'],
  ['/executor/assignments', 'Két được phân công'],
  ['/executor/notifications', 'Thông báo'],
  ['/executor/signing-key', 'Khóa ký số'],
]
const LEGAL_LINKS = [
  ['/verifier/handovers', 'Hồ sơ thẩm định'],
  ['/verifier/disputes', 'Khiếu nại'],
  ['/verifier/notifications', 'Thông báo'],
  ['/verifier/signing-key', 'Khóa ký số'],
]
const BENEFICIARY_LINKS = [
  ['/beneficiary/handovers', 'Hồ sơ thụ hưởng'],
  ['/beneficiary/assets', 'Tài sản'],
  ['/beneficiary/notifications', 'Thông báo'],
  ['/beneficiary/signing-key', 'Khóa ký số'],
]
const ADMIN_LINKS = [
  ['/admin/users', 'Người dùng'],
  ['/admin/handovers', 'Hồ sơ bàn giao'],
  ['/admin/asset-types', 'Loại tài sản'],
  ['/admin/settings', 'Cấu hình'],
  ['/admin/plans', 'Gói dịch vụ'],
  ['/admin/subscriptions', 'Đăng ký gói'],
  ['/admin/transactions', 'Giao dịch'],
  ['/admin/audit-logs', 'Nhật ký hệ thống'],
  ['/admin/security', 'An ninh'],
]

export default function App() {
  return (
    <Routes>
      {/* Khu Chủ sở hữu có khung riêng, không nằm trong PublicLayout */}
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

        <Route path="/executor" element={<ProtectedRoute allowedRoles={['Executor']}>
          <WorkspaceArea label="Khu vực Người thi hành" links={EXECUTOR_LINKS} requireSigning />
        </ProtectedRoute>}>
          <Route index element={<Navigate to="handovers" replace />} />
          <Route path="handovers" element={<HandoverListPage title="Hồ sơ được giao" kicker="Người thi hành" path="/executor/handovers" detailBase="/executor/handovers" />} />
          <Route path="handovers/:requestId" element={<HandoverDetailPage role="Executor" />} />
          <Route path="overview" element={<HandoverListPage title="Tổng quan hồ sơ" kicker="Người thi hành" path="/executor/handovers/overview" detailBase="/executor/handovers" filter />} />
          <Route path="assignments" element={<ExecutorAssignmentsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="signing-key" element={<SigningKeyPage />} />
        </Route>

        <Route path="/verifier" element={<ProtectedRoute allowedRoles={['LegalVerifier']}>
          <WorkspaceArea label="Khu vực Người thẩm định" links={LEGAL_LINKS} requireSigning />
        </ProtectedRoute>}>
          <Route index element={<Navigate to="handovers" replace />} />
          <Route path="handovers" element={<HandoverListPage title="Hồ sơ thẩm định" kicker="Người thẩm định" path="/legal/handovers" detailBase="/verifier/handovers" filter legalOnly />} />
          <Route path="handovers/:requestId" element={<HandoverDetailPage role="LegalVerifier" />} />
          <Route path="disputes" element={<LegalDisputesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="signing-key" element={<SigningKeyPage />} />
        </Route>

        <Route path="/beneficiary" element={<ProtectedRoute allowedRoles={['Beneficiary']}>
          <WorkspaceArea label="Khu vực Người thụ hưởng" links={BENEFICIARY_LINKS} requireSigning />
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

        <Route path="/admin" element={<ProtectedRoute allowedRoles={['Admin']}>
          <WorkspaceArea label="Khu vực Quản trị" links={ADMIN_LINKS} />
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
