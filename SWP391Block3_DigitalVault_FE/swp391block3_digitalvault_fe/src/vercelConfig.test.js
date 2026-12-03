import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Test bảo vệ cấu hình Vercel: sai thứ tự rewrite sẽ làm mọi lệnh gọi API trả về index.html thay vì dữ liệu
const config = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'vercel.json'), 'utf8'))
const rewrites = config.rewrites ?? []

describe('vercel.json', () => {
  it('rewrites_ApiPath_ProxiesToRenderBackendKeepingThePath', () => {
    const api = rewrites.find((rule) => rule.source === '/api/:path*')

    expect(api).toBeDefined()
    expect(api.destination).toBe('https://legacyvault-be.onrender.com/api/:path*')
  })

  it('rewrites_AnyOtherPath_FallsBackToIndexHtmlForClientSideRouting', () => {
    const fallback = rewrites.find((rule) => rule.destination === '/index.html')

    expect(fallback).toBeDefined()
  })

  it('rewrites_SpaFallback_DoesNotSwallowApiRequests', () => {
    const fallback = rewrites.find((rule) => rule.destination === '/index.html')

    // Quy tắc dự phòng phải loại trừ /api, nếu không POST /api/... có thể bị chuyển về index.html
    expect(fallback.source).toContain('(?!api/)')
  })

  it('rewrites_ApiRule_ComesBeforeSpaFallback', () => {
    const apiIndex = rewrites.findIndex((rule) => rule.source === '/api/:path*')
    const fallbackIndex = rewrites.findIndex((rule) => rule.destination === '/index.html')

    expect(apiIndex).toBeGreaterThanOrEqual(0)
    expect(apiIndex).toBeLessThan(fallbackIndex)
  })

  it('config_Always_ContainsNoSecrets', () => {
    expect(JSON.stringify(config)).not.toMatch(/password|secret|token|key/i)
  })
})
