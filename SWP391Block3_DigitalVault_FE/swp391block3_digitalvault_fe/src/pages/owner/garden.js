// Trạng thái cây chuối trong Vườn ký ức, suy ra từ dữ liệu điểm danh của BE
const DAY = 24 * 60 * 60 * 1000
// Dùng khi BE chưa trả nextDueAt
const DEFAULT_FREQUENCY_DAYS = 30

export const STAGE_NAMES = ['Hạt giống chưa nảy mầm', 'Mầm chuối', 'Cây chuối non', 'Cây chuối lớn', 'Cây chuối trổ buồng']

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
