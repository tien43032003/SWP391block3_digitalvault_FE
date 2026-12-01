// Nội dung văn bản của landing page, tách khỏi component để dễ chỉnh sửa.
// Quy ước: không đưa số liệu thống kê khi chưa có nguồn xác thực, và chỉ nêu tính năng BE đã có.

export const NAV_LINKS = [
  { label: 'Cách hoạt động', href: '#hero' },
  { label: 'Vai trò', href: '#roles' },
  { label: 'Quy trình', href: '#lifecycle' },
  { label: 'Hỏi đáp', href: '#faq' },
]

// Cửa sổ tiến độ cuộn (0..1) của phần giới thiệu và ba chương trong hero
export const INTRO_WINDOW = [-0.1, 0.2]

export const CHAPTERS = [
  {
    number: '01 / 03',
    title: 'Lưu trữ',
    text: 'Chủ sở hữu đưa tài sản và tài liệu vào két, rồi chỉ định người thực thi và người thụ hưởng.',
    window: [0.27, 0.46],
  },
  {
    number: '02 / 03',
    title: 'Xác minh',
    text: 'Hồ sơ bàn giao do người thực thi nộp được người xác minh độc lập kiểm tra tính pháp lý.',
    window: [0.53, 0.72],
  },
  {
    number: '03 / 03',
    title: 'Bàn giao',
    text: 'Người thụ hưởng xác thực bằng mã OTP, nhận tài sản và xác nhận đã nhận.',
    window: [0.79, 1.1],
  },
]

export const PROBLEMS = [
  {
    title: 'Không biết có những gì, ở đâu',
    text: 'Tài sản số nằm rải rác ở nhiều nơi, không có một danh mục tập trung mà người thân có thể tin cậy.',
  },
  {
    title: 'Không vào được',
    text: 'Mật khẩu chỉ nằm trong đầu chủ sở hữu, còn các nền tảng thường từ chối khi thiếu giấy tờ phù hợp.',
  },
  {
    title: 'Không chứng minh được quyền thừa kế',
    text: 'Quy trình thủ công, rời rạc, dễ thất lạc và dễ bị lạm dụng khi không có người xác minh độc lập.',
  },
]

export const ROLES = [
  { key: 'Executor', title: 'Người thực thi', text: 'Soạn và nộp hồ sơ bàn giao kèm tài liệu.' },
  { key: 'Verifier', title: 'Người xác minh', text: 'Duyệt, từ chối hoặc yêu cầu bổ sung.' },
  { key: 'Beneficiary', title: 'Người thụ hưởng', text: 'Xác thực OTP và nhận tài sản.' },
]

// Vòng đời hồ sơ bàn giao, khớp các trạng thái của BE
export const LIFECYCLE = [
  { title: 'Bản nháp', text: 'Người thực thi soạn hồ sơ' },
  { title: 'Đã nộp', text: 'Chờ người xác minh' },
  { title: 'Cần bổ sung', text: 'Có yêu cầu thêm thông tin' },
  { title: 'Đã duyệt', text: 'Hợp lệ về pháp lý' },
  { title: 'Hoàn tất', text: 'Người thụ hưởng đã nhận' },
]

export const AUDIT_LOGS = [
  { action: 'Đăng nhập hai bước', result: 'Success' },
  { action: 'Nộp hồ sơ bàn giao', result: 'Success' },
  { action: 'Tải tài liệu không đủ quyền', result: 'Denied' },
  { action: 'Xác minh duyệt hồ sơ', result: 'Success' },
]

export const FAQS = [
  {
    question: 'Ai được xem tài sản trong két của tôi?',
    answer: 'Chỉ những người bạn chỉ định theo vai trò, và chỉ sau khi hồ sơ bàn giao được người xác minh chấp thuận.',
  },
  {
    question: 'Người thụ hưởng nhận tài sản như thế nào?',
    answer: 'Họ đăng nhập, xác thực bằng mã OTP, xem tài sản thừa kế rồi xác nhận đã nhận.',
  },
  {
    question: 'Nếu hồ sơ thiếu thông tin thì sao?',
    answer: 'Người xác minh có thể yêu cầu bổ sung kèm lý do. Người thực thi cập nhật rồi nộp lại.',
  },
  {
    question: 'Tôi đăng nhập bằng cách nào?',
    answer: 'Bằng email và mật khẩu kèm mã OTP, hoặc bằng tài khoản Google nếu được bật.',
  },
  {
    question: 'LegacyVault có thay thế di chúc không?',
    answer:
      'Không. LegacyVault hỗ trợ quy trình và bằng chứng bàn giao, không thay thế luật sư hay di chúc hợp lệ. Giá trị pháp lý phụ thuộc quy định của từng nơi.',
  },
]

export const FOOTER_COLUMNS = [
  {
    title: 'Sản phẩm',
    links: [
      { label: 'Cách hoạt động', href: '#hero' },
      { label: 'Vai trò', href: '#roles' },
      { label: 'Vòng đời hồ sơ', href: '#lifecycle' },
      { label: 'Nhật ký', href: '#audit' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { label: 'Đăng nhập', href: '/login' },
      { label: 'Đăng ký', href: '/register' },
      { label: 'Quên mật khẩu', href: '/forgot-password' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { label: 'Câu hỏi thường gặp', href: '#faq' },
      { label: 'Điều khoản sử dụng', href: '#' },
      { label: 'Chính sách bảo mật', href: '#' },
      { label: 'Liên hệ nhóm', href: '#' },
    ],
  },
]

export const DISCLAIMER =
  'LegacyVault hỗ trợ quy trình và bằng chứng bàn giao, không thay thế luật sư hay di chúc hợp lệ. Giá trị pháp lý phụ thuộc quy định của từng nơi.'
