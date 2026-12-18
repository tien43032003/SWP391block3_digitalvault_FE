// Nhãn trạng thái khiếu nại, tách riêng vì "Rejected" ở đây khác hồ sơ thẩm định
const LABELS = { Open: 'Đang chờ xử lý', Resolved: 'Đã giải quyết', Rejected: 'Đã bác bỏ' }

export const disputeStatuses = Object.keys(LABELS)
export const disputeStatusLabel = (status) => LABELS[status] ?? status
