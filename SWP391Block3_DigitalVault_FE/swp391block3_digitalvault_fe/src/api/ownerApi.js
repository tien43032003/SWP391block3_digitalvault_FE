import axiosClient from './axiosClient'

// Các hàm gọi API của Chủ sở hữu (/api/owner). BE trả thẳng DTO; danh sách có dạng { page, pageSize, items }.
// Các lệnh ghi bị chặn với mã lỗi SUBSCRIPTION_EXPIRED (403) khi gói dịch vụ hết hạn

// Danh sách két của tôi
export async function listVaults({ page = 1, pageSize = 20 } = {}) {
  const response = await axiosClient.get('/owner/vaults', { params: { page, pageSize } })
  return response.data
}

// Tạo két mới, trả về VaultDto
export async function createVault({ name, description }) {
  const response = await axiosClient.post('/owner/vaults', { name, description })
  return response.data
}

// Sửa tên và mô tả két, trả về VaultDto
export async function updateVault(vaultId, { name, description }) {
  const response = await axiosClient.put(`/owner/vaults/${vaultId}`, { name, description })
  return response.data
}

// Đóng két (BE trả 204, không có nội dung)
export async function closeVault(vaultId) {
  await axiosClient.post(`/owner/vaults/${vaultId}/close`)
}

// Danh sách tài sản của tôi; truyền vaultId để chỉ lấy tài sản trong một két
export async function listAssets({ vaultId, page = 1, pageSize = 20 } = {}) {
  const params = { page, pageSize }
  if (vaultId) params.vaultId = vaultId
  const response = await axiosClient.get('/owner/assets', { params })
  return response.data
}

// Chi tiết một tài sản kèm danh sách tài liệu, trả về AssetDto
export async function getAsset(assetId) {
  const response = await axiosClient.get(`/owner/assets/${assetId}`)
  return response.data
}

// Tạo tài sản trong một két. BE từ chối trường lạ nên chỉ gửi đúng bốn trường
export async function createAsset({ vaultId, name, type, description }) {
  const response = await axiosClient.post('/owner/assets', { vaultId, name, type, description })
  return response.data
}

// Chi tiết một két, trả về VaultDto
export async function getVault(vaultId) {
  const response = await axiosClient.get(`/owner/vaults/${vaultId}`)
  return response.data
}

// Sửa tài sản (không đổi được két chứa). BE từ chối trường lạ nên chỉ gửi đúng ba trường
export async function updateAsset(assetId, { name, type, description }) {
  const response = await axiosClient.put(`/owner/assets/${assetId}`, { name, type, description })
  return response.data
}

// Thu hồi tài sản (BE trả 204, dữ liệu vẫn được giữ)
export async function revokeAsset(assetId) {
  await axiosClient.post(`/owner/assets/${assetId}/revoke`)
}

// Người đồng sở hữu của một tài sản (kể cả đã xoá); lấy tối đa 100 dòng
export async function listAllocations(assetId, { page = 1, pageSize = 100 } = {}) {
  const response = await axiosClient.get(`/owner/assets/${assetId}/allocations`, { params: { page, pageSize } })
  return response.data
}

// Gán người thụ hưởng bằng email. Email chưa có tài khoản thì BE gửi thư mời rồi trả 404
export async function assignBeneficiary(assetId, { email, relationship, allocation }) {
  const input = allocation === undefined ? { email, relationship } : { email, allocation }
  const response = await axiosClient.post(`/owner/assets/${assetId}/beneficiaries`, input)
  return response.data
}

// Đổi quan hệ của một người đồng sở hữu
export async function changeRelationship(assetId, assignmentId, relationship) {
  const response = await axiosClient.put(`/owner/assets/${assetId}/allocations/${assignmentId}`, { relationship })
  return response.data
}

export async function changeAllocation(assetId, assignmentId, allocation) {
  const response = await axiosClient.put(`/owner/assets/${assetId}/allocations/${assignmentId}`, { allocation })
  return response.data
}

// Xoá một người đồng sở hữu
export async function revokeAllocation(assetId, assignmentId) {
  await axiosClient.post(`/owner/assets/${assetId}/allocations/${assignmentId}/revoke`)
}

// Người thụ hưởng trên mọi tài sản của tôi
export async function listBeneficiaries({ page = 1, pageSize = 20 } = {}) {
  const response = await axiosClient.get('/owner/beneficiaries', { params: { page, pageSize } })
  return response.data
}

// Loại tài sản đang được bật, do admin quản lý
export async function listAssetTypes() {
  const response = await axiosClient.get('/asset-types')
  return response.data
}
