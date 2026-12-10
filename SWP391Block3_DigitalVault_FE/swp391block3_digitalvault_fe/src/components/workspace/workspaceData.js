import { useCallback } from 'react'
import { get } from '../../api/workspaceApi'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'

const STATUS = {
  Active: 'Đang hoạt động', Closed: 'Đã đóng', Revoked: 'Đã thu hồi',
  Pending_Executor: 'Chờ người thi hành tiếp nhận', Draft: 'Đang chuẩn bị',
  Pending_Legal: 'Chờ thẩm định', Pending: 'Đang chờ', Additional_Info: 'Cần bổ sung',
  Approved: 'Đã duyệt', Rejected: 'Đã từ chối thẩm định', In_Progress: 'Đang bàn giao',
  Completed: 'Đã hoàn tất', Cancelled: 'Đã hủy', Declined: 'Đã từ chối tiếp nhận',
  Received: 'Đã nhận', Confirmed: 'Đã xác nhận', AutoAssigned: 'Được phân công tự động',
  Locked: 'Đã khóa', Disabled: 'Đã vô hiệu hóa', Scheduled: 'Chờ kích hoạt',
  Expired: 'Đã hết hạn', Success: 'Thành công', Paid: 'Đã thanh toán', Failed: 'Thất bại',
  NotConfirmed: 'Chưa xác minh', ReportedDeceased: 'Đã nộp giấy chứng tử',
  ConfirmedDeceased: 'Đã xác minh qua đời',
}

export const statusLabel = (status) => STATUS[status] ?? status
export const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date)
}
export const money = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
export const PAGE_SIZE = 20

export async function loadAllPages(loadPage, pageSize = 100) {
  const items = []
  for (let page = 1; ; page += 1) {
    const result = await loadPage({ page, pageSize })
    items.push(...result.items)
    if (result.items.length < pageSize) return items
  }
}

export function useApiData(path, page) {
  return useWorkspaceData(useCallback(
    () => get(path, page === undefined ? undefined : { page, pageSize: PAGE_SIZE }),
    [path, page],
  ))
}
