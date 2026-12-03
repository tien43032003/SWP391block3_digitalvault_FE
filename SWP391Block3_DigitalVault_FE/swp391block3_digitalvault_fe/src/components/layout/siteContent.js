// Nội dung header và footer dùng chung cho mọi trang công khai.
// Liên kết neo viết dạng "/#id" để vẫn đúng khi đang ở trang khác (đăng nhập, đăng ký...)

export const NAV_LINKS = [
  { label: 'Cách hoạt động', href: '/#hero' },
  { label: 'Vai trò', href: '/#roles' },
  { label: 'Quy trình', href: '/#lifecycle' },
  { label: 'Hỏi đáp', href: '/#faq' },
]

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
  'LegacyVault hỗ trợ quy trình và bằng chứng bàn giao, không thay thế luật sư hay di chúc hợp lệ. Giá trị pháp lý phụ thuộc quy định của từng nơi.'
