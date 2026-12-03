import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Test bảo vệ: jsdom không dựng được bố cục thật nên kiểm tra thẳng nội dung CSS cho lỗi dễ tái phát
const css = readFileSync(join(import.meta.dirname, 'landing.css'), 'utf8')

function blockOf(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`(^|\\n)${escaped}\\s*\\{([^}]*)\\}`))
  return match ? match[2] : ''
}

describe('landing.css', () => {
  it('lvPage_DoesNotCreateScrollContainer_SoStickyElementsKeepWorking', () => {
    // overflow hidden/auto/scroll trên tổ tiên làm position: sticky ngừng dính khi cuộn.
    // Dùng overflow-x: clip để vẫn chặn tràn ngang mà không tạo vùng cuộn
    const block = blockOf('.lv-page')

    expect(block).not.toMatch(/overflow(-x|-y)?\s*:\s*(hidden|auto|scroll)/)
  })

  it('lvProcessLeft_IsSticky_SoBigStepNumberStaysInView', () => {
    expect(blockOf('.lv-process-left')).toMatch(/position\s*:\s*sticky/)
  })

  it('lvHeader_IsSticky_SoNavigationStaysAtTop', () => {
    expect(blockOf('.lv-header')).toMatch(/position\s*:\s*sticky/)
  })
})
