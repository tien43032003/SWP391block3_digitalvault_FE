// Nội dung văn bản của landing page, tách khỏi component để dễ chỉnh sửa.
// Quy ước: không đưa số liệu thống kê khi chưa có nguồn xác thực, và chỉ nêu tính năng BE đã có.

// Các bước hiện trong thẻ hồ sơ minh hoạ ở hero (trạng thái chỉ để minh hoạ, không phải dữ liệu thật)
export const HERO_STEPS = [
  { title: 'Chủ sở hữu lập di nguyện', text: 'Két, tài sản và người thừa kế', status: 'Hoàn tất', state: 'done' },
  { title: 'Người thực thi gửi hồ sơ', text: 'Kèm giấy tờ chứng minh', status: 'Hoàn tất', state: 'done' },
  { title: 'Người xác minh thẩm định', text: 'Kiểm tra tính hợp lệ', status: 'Đang xử lý', state: 'now' },
  { title: 'Mở quyền cho người thừa kế', text: 'Chỉ sau khi được duyệt', status: 'Chờ', state: 'wait' },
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
    question: 'DigitalVault có thay thế di chúc không?',
    answer:
      'Không. DigitalVault hỗ trợ quy trình và bằng chứng bàn giao, không thay thế luật sư hay di chúc hợp lệ. Giá trị pháp lý phụ thuộc quy định của từng nơi.',
  },
]
