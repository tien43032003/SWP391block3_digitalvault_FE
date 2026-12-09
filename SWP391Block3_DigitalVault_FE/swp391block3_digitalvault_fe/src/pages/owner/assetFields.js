// Ô nhập riêng của từng loại tài sản.
// plain: lưu vào Mô tả (BE không mã hoá). secret: gom thành tệp hoặc tải lên (BE mã hoá)
const text = (label, hint) => ({ label, kind: 'text', hint })
const area = (label, hint) => ({ label, kind: 'textarea', hint })
const password = (label) => ({ label, kind: 'password' })
const file = (label, accept) => ({ label, kind: 'file', accept })

const IMAGES = '.png,.jpg,.jpeg'
export const ALL_FILES = '.pdf,.png,.jpg,.jpeg,.txt'

export const ASSET_FIELDS = {
  SafeCode: {
    plain: [text('Vị trí két', 'Ví dụ: tủ phòng ngủ tầng 2')],
    secret: [password('Mã mở két'), area('Hướng dẫn mở')],
  },
  DigitalKey: {
    plain: [text('Dùng cho thiết bị/dịch vụ nào', 'Ví dụ: ổ cứng sao lưu')],
    secret: [password('Khóa'), area('Mã khôi phục')],
  },
  SocialAccount: {
    plain: [text('Nền tảng', 'Facebook, Zalo, Instagram...'), text('Tên đăng nhập')],
    secret: [password('Mật khẩu'), area('Mã dự phòng'), area('Lời dặn (giữ, xóa hay tưởng niệm)')],
  },
  Photo: {
    plain: [area('Mô tả bộ ảnh', 'Ví dụ: ảnh cưới năm 2015')],
    secret: [file('Tệp ảnh (chọn được nhiều)', IMAGES)],
  },
  Diary: {
    plain: [text('Giai đoạn', 'Ví dụ: 2010 - 2015'), area('Ghi chú')],
    secret: [area('Nội dung'), file('Hoặc tải tệp nhật ký', ALL_FILES)],
  },
  Will: {
    plain: [{ label: 'Ngày lập', kind: 'date' }, text('Nơi giữ bản gốc', 'Ví dụ: văn phòng công chứng')],
    secret: [file('Tệp bản di chúc', '.pdf,.png,.jpg,.jpeg')],
  },
  Memento: {
    plain: [area('Câu chuyện về kỷ vật'), text('Nơi cất giữ')],
    secret: [file('Ảnh kỷ vật', IMAGES)],
  },
}

const MAX_FILE_BYTES = 10 * 1024 * 1024
const FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'text/plain']

export function fileError(files) {
  const bad = files.find((item) => item.size > MAX_FILE_BYTES || !FILE_TYPES.includes(item.type))
  return bad ? `Tệp "${bad.name}" không hợp lệ: chỉ nhận PDF, PNG, JPG, TXT, tối đa 10 MB.` : ''
}

const filled = (fields, values) => fields
  .filter((field) => field.kind !== 'file')
  .map((field) => [field.label, (values[field.label] ?? '').trim()])
  .filter(([, value]) => value)

export const plainDescription = (fields, values) =>
  filled(fields, values).map(([label, value]) => `${label}: ${value}`).join('\n')

// Các ô bí mật được gom thành một tệp văn bản để BE mã hoá khi lưu
export function secretFile(fields, values) {
  const entries = filled(fields, values)
  if (!entries.length) return null
  const content = entries.map(([label, value]) => `${label}:\n${value}\n`).join('\n')
  return new File([content], 'noi-dung-bao-mat.txt', { type: 'text/plain' })
}
