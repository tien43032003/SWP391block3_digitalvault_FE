// Trạng thái cây chuối trong Vườn ký ức, suy ra từ dữ liệu điểm danh của BE
const DAY = 24 * 60 * 60 * 1000
// Dùng khi BE chưa trả nextDueAt
const DEFAULT_FREQUENCY_DAYS = 30

export const STAGE_NAMES = ['Hạt giống chưa nảy mầm', 'Mầm chuối', 'Cây chuối non', 'Cây chuối lớn', 'Cây chuối trổ buồng']

// Số lần tưới để lên giai đoạn kế tiếp (theo chỉ số giai đoạn hiện tại)
export const NEXT_STAGE_AT = [1, 3, 6, 12]

// Các khung trong phần "Quá trình lớn lên"
export const FRAMES = [
  { name: 'Hạt giống', note: 'Chưa tưới lần nào', mark: '1', stage: 0 },
  { name: 'Mầm chuối', note: '1 – 2 lần tưới', mark: '2', stage: 1 },
  { name: 'Cây non', note: '3 – 5 lần tưới', mark: '3', stage: 2 },
  { name: 'Cây lớn', note: '6 – 11 lần tưới', mark: '4', stage: 3 },
  { name: 'Trổ buồng', note: 'Từ 12 lần tưới', mark: '5', stage: 4 },
  { name: 'Đang héo', note: 'Quá hạn tưới', mark: '!', stage: 3, wilted: true },
  { name: 'Đã chết', note: 'Quá thời gian ân hạn', mark: '×', stage: 3, wilted: true, dead: true },
]

export function gardenState({ lastConfirmedAliveAt, nextDueAt, totalCheckIns, frequencyDays, gracePeriodDays }, now = new Date()) {
  if (!lastConfirmedAliveAt) return { stage: 0, wilted: false }

  const due = nextDueAt
    ? new Date(nextDueAt).getTime()
    : new Date(lastConfirmedAliveAt).getTime() + (frequencyDays ?? DEFAULT_FREQUENCY_DAYS) * DAY

  let stage = 2
  if (totalCheckIns != null) {
    if (totalCheckIns >= 12) stage = 4
    else if (totalCheckIns >= 6) stage = 3
    else stage = totalCheckIns >= 3 ? 2 : 1
  }

  const wilted = now.getTime() > due
  // Quá cả thời gian ân hạn thì cây chết. BE không trả gracePeriodDays thì chỉ coi là héo
  const dead = gracePeriodDays != null && now.getTime() > due + gracePeriodDays * DAY
  return dead ? { stage, wilted, dead } : { stage, wilted }
}
