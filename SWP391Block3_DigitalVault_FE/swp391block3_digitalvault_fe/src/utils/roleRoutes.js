// Trang chủ theo vai trò, xếp theo thứ tự ưu tiên khi một người có nhiều vai trò.
// Tên vai trò khớp với BE: Admin, Owner, Executor, Beneficiary, LegalVerifier
const ROLE_HOMES = [
  ['Admin', '/admin/users', 'Quản trị'],
  ['LegalVerifier', '/verifier/handovers', 'Người thẩm định'],
  ['Owner', '/owner/vaults', 'Chủ sở hữu'],
  ['Executor', '/executor/handovers', 'Người thi hành'],
  ['Beneficiary', '/beneficiary/handovers', 'Người thụ hưởng'],
]

// Vai trò không có trong danh sách trên về trang gốc
export function homeForRoles(roles) {
  const owned = roles ?? []
  for (const [role, path] of ROLE_HOMES) {
    if (owned.includes(role)) return path
  }
  return '/'
}

export function workspacesForRoles(roles) {
  return ROLE_HOMES.filter(([role]) => roles?.includes(role))
}

// Chỉ chấp nhận đường dẫn nội bộ để quay lại sau khi đăng nhập; loại URL ngoài và các trang đăng nhập (tránh vòng lặp)
export function safeRedirectPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  if (path === '/login' || path.startsWith('/login/')) return null
  return path
}

// Quay lại đường dẫn cũ nếu tài khoản đăng nhập có quyền vào cổng đó.
export function redirectAfterLogin(roles, fromPath) {
  const path = safeRedirectPath(fromPath)
  const area = path?.split('/')[1]?.toLowerCase()
  const [requiredRole] = ROLE_HOMES.find(([, home]) => home.split('/')[1] === area) ?? []

  if (path && (!requiredRole || roles?.includes(requiredRole))) return path
  return homeForRoles(roles)
}
