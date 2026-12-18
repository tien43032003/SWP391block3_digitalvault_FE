// Nội dung header và footer dùng chung cho mọi trang công khai.
// Liên kết neo viết dạng "/#id" để vẫn đúng khi đang ở trang khác (đăng nhập, đăng ký...)

export const NAV_LINKS = [
  { label: 'Quy trình', href: '/#lifecycle' },
  { label: 'Vai trò', href: '/#roles' },
  { label: 'Hỏi đáp', href: '/#faq' },
]

// Menu xổ "Giải pháp" ở header: mỗi mục trỏ tới phần tương ứng của trang chủ
export const SOLUTION_LINKS = [
  { label: 'Két số', text: 'Gom tài sản theo mục đích', href: '/#hero' },
  { label: 'Người thừa kế', text: 'Chỉ định và phân quyền', href: '/#roles' },
  { label: 'Bàn giao có kiểm soát', text: 'Xác minh nhiều lớp', href: '/#lifecycle' },
  { label: 'Nhật ký hoạt động', text: 'Theo dõi mọi thao tác', href: '/#audit' },
]

export const UTILITY_LINKS = [
  { label: 'Hỗ trợ', href: '/#faq' },
  { label: 'Bảo mật', href: '/#audit' },
]

export const TAGLINE = 'Nền tảng lưu trữ và bàn giao tài sản số'

export const FOOTER_COLUMNS = [
  {
    title: 'Sản phẩm',
    links: [
      { label: 'Cách hoạt động', href: '/#hero' },
      { label: 'Vai trò', href: '/#roles' },
      { label: 'Vòng đời hồ sơ', href: '/#lifecycle' },
      { label: 'Nhật ký', href: '/#audit' },
    ],
  },
  {
    title: 'Vai trò',
    links: [
      { label: 'Người thực thi', href: '/#roles' },
      { label: 'Người xác minh', href: '/#roles' },
      { label: 'Người thụ hưởng', href: '/#roles' },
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
      { label: 'Câu hỏi thường gặp', href: '/#faq' },
      { label: 'Điều khoản sử dụng', href: '#' },
      { label: 'Chính sách bảo mật', href: '#' },
      { label: 'Liên hệ nhóm', href: '#' },
    ],
  },
]

export const DISCLAIMER =
  'DigitalVault hỗ trợ quy trình và bằng chứng bàn giao, không thay thế luật sư hay di chúc hợp lệ. Giá trị pháp lý phụ thuộc quy định của từng nơi.'
