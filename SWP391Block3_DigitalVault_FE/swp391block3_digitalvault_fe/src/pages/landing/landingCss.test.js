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
  it('lvPage_DoesNotCreateScrollContainer_SoStickyHeroKeepsWorking', () => {
    // overflow hidden/auto/scroll trên tổ tiên làm position: sticky của hero ngừng dính khi cuộn.
    // Dùng overflow-x: clip để vẫn chặn tràn ngang mà không tạo vùng cuộn
    const block = blockOf('.lv-page')

    expect(block).not.toMatch(/overflow(-x|-y)?\s*:\s*(hidden|auto|scroll)/)
  })

  it('lvTrack_HasStickyChild_SoHeroPinningIsDefined', () => {
    expect(blockOf('.lv-sticky')).toMatch(/position\s*:\s*sticky/)
  })
})
