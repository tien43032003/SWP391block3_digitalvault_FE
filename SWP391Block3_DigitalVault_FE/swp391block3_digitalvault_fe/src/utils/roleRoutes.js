// Trang chủ theo vai trò, xếp theo thứ tự ưu tiên khi một người có nhiều vai trò.
// Tên vai trò khớp với BE: Admin, Owner, Executor, Beneficiary, LegalVerifier
const ROLE_HOMES = [
  ['Admin', '/admin/users'],
  ['LegalVerifier', '/verifier/handovers'],
  ['Owner', '/owner/vaults'],
  ['Executor', '/executor/handovers'],
  ['Beneficiary', '/beneficiary/handovers'],
]

// Vai trò không có trong danh sách trên về trang gốc
export function homeForRoles(roles) {
  const owned = roles ?? []
  for (const [role, path] of ROLE_HOMES) {
    if (owned.includes(role)) return path
  }
  return '/'
}

// Chỉ chấp nhận đường dẫn nội bộ để quay lại sau khi đăng nhập; loại URL ngoài và các trang đăng nhập (tránh vòng lặp)
export function safeRedirectPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  if (path === '/login' || path.startsWith('/login/')) return null
  return path
}
