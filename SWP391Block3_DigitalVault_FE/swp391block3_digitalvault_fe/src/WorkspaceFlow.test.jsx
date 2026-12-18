import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { activateTestSigningKey } from './testUtils/activeSigningKey'
import App from './App'
import { AuthContext } from './contexts/authContextValue'
import * as api from './api/workspaceApi'
import * as ownerApi from './api/ownerApi'

vi.mock('./api/workspaceApi', async (importOriginal) => ({
  ...await importOriginal(),
  get: vi.fn(),
  getOptional: vi.fn(),
  post: vi.fn(),
}))

vi.mock('./api/ownerApi')

const page = (items) => ({ page: 1, pageSize: 20, items })

function renderPortal(path, roles) {
  render(
    <AuthContext.Provider value={{ isLoading: false, isAuthenticated: true, user: { roles, fullName: 'Nguyễn An' } }}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  api.getOptional.mockResolvedValue(null)
})

beforeAll(() => activateTestSigningKey())
function expectPortalNavigation(role, activePage) {
  const menu = screen.getByRole('navigation', { name: 'Khu vực ' + role })
  expect(menu.closest('aside')).toBeInTheDocument()
  expect(within(menu).getByRole('link', { name: activePage })).toHaveAttribute('aria-current', 'page')
  expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
}

describe('Luồng hồ sơ trong giao diện mới', () => {
  it('xem tài sản trong đúng két và tạo tài sản theo vaultId', async () => {
    const vault = { vaultId: 8, name: 'Két gia đình', status: 'Active' }
    ownerApi.listVaults.mockResolvedValue(page([vault]))
    ownerApi.getVault.mockResolvedValue(vault)
    ownerApi.listAssets.mockResolvedValue(page([]))
    ownerApi.createAsset.mockResolvedValue({ assetId: 19 })
    renderPortal('/owner/vaults', ['Owner'])

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Thêm tài sản mới' }))
    await user.type(screen.getByLabelText('Tên tài sản'), 'Tài liệu gia đình')
    await user.selectOptions(screen.getByLabelText(/Loại tài sản/), 'Will')
    await user.click(screen.getByRole('button', { name: 'Lưu tài sản' }))

    expect(await screen.findByText('Đã thêm tài sản "Tài liệu gia đình".')).toBeInTheDocument()
    expect(ownerApi.listAssets).toHaveBeenCalledWith({ vaultId: 8, page: 1, pageSize: 100 })
    expect(ownerApi.createAsset).toHaveBeenCalledWith({
      vaultId: 8, name: 'Tài liệu gia đình', type: 'Will', description: null,
    })
  })

  it('mở bước nộp giấy chứng tử sau khi Executor tiếp nhận', async () => {
    const path = '/executor/handovers/17'
    let status = 'Pending_Executor'
    api.get.mockImplementation(async (url) => {
      if (url === path) return { requestId: 17, status, documents: [], cases: [] }
      if (url === path + '/owner-status') return { status: 'NotConfirmed', lastConfirmedAliveAt: null }
      if (url === path + '/history' || url === path + '/legal-verifiers') return []
      throw new Error(url)
    })
    api.post.mockImplementation(async () => {
      status = 'Draft'
      return { requestId: 17, status }
    })
    renderPortal('/executor/handovers/17', ['Executor'])
    const user = userEvent.setup()

    const accept = await screen.findByRole('button', { name: 'Tiếp nhận hồ sơ' })
    expectPortalNavigation('Người thi hành', 'Hồ sơ được giao')
    expect(screen.queryByLabelText('Tệp giấy chứng tử')).not.toBeInTheDocument()
    await user.click(accept)

    expect(await screen.findByLabelText('Tệp giấy chứng tử')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith(path + '/accept')
    expect(screen.queryByRole('button', { name: 'Tiếp nhận hồ sơ' })).not.toBeInTheDocument()
  })

  it('lọc tổng quan Executor theo chủ sở hữu và phạm vi, rồi đặt lại phân trang', async () => {
    const path = '/executor/handovers/overview'
    const requests = Array.from({ length: 20 }, (_, index) => ({
      requestId: index + 1,
      status: 'Completed',
      owner: { userId: 42, fullName: 'Nguyễn An' },
      isAssignedToMe: true,
    }))
    api.get.mockResolvedValue(page(requests))
    renderPortal('/executor/overview', ['Executor'])
    const user = userEvent.setup()

    await user.selectOptions(screen.getByLabelText('Trạng thái hồ sơ'), 'Completed')
    await user.selectOptions(screen.getByLabelText('Phạm vi phân công'), 'mine')
    await user.click(await screen.findByRole('button', { name: 'Trang sau' }))
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(path, expect.objectContaining({
      page: 2, status: 'Completed', assignedOnly: true,
    })))

    await user.type(screen.getByLabelText('Mã chủ sở hữu'), '42')
    await user.click(screen.getByRole('button', { name: 'Lọc theo chủ sở hữu' }))
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(path, {
      page: 1, pageSize: 20, status: 'Completed', assignedOnly: true, ownerId: 42,
    }))
    expect(screen.getAllByText('Chủ sở hữu: Nguyễn An · Mã 42')).toHaveLength(20)

    await user.click(screen.getByRole('button', { name: 'Bỏ lọc chủ sở hữu' }))
    expect(screen.getByLabelText('Mã chủ sở hữu')).toHaveValue(null)
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith(path, {
      page: 1, pageSize: 20, status: 'Completed', assignedOnly: true, ownerId: undefined,
    }))
  })

  it('lọc được hồ sơ đã hủy trong khu vực Verifier', async () => {
    api.get.mockImplementation(async (url, params) => {
      if (url === '/legal/handovers' && params.status === 'Cancelled') {
        return page([{ requestId: 51, status: 'Cancelled', vaultName: 'Két đã hủy hồ sơ' }])
      }
      return page([])
    })
    renderPortal('/verifier/handovers', ['LegalVerifier'])

    await userEvent.selectOptions(screen.getByLabelText('Trạng thái hồ sơ'), 'Đã hủy')

    expect(await screen.findByRole('link', { name: 'Két đã hủy hồ sơ' })).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/legal/handovers', { page: 1, pageSize: 20, status: 'Cancelled' })
  })

  it.each([
    ['Executor', '/executor/handovers/51', '/executor/handovers/51'],
    ['LegalVerifier', '/verifier/handovers/51', '/legal/handovers/51'],
  ])('hiển thị tỷ lệ phân bổ theo tài sản cho %s', async (role, route, path) => {
    const request = {
      requestId: 51, status: 'Completed', cases: [
        { handoverId: 1, assetName: 'Di chúc', beneficiaryName: 'Nguyễn An', allocationPercentage: 12.35 },
        { handoverId: 2, assetName: 'Ảnh gia đình', beneficiaryName: 'Trần Bình' },
      ],
    }
    api.get.mockImplementation(async (url) => {
      if (url === path) return role === 'LegalVerifier' ? { request, verification: { status: 'Approved' } } : request
      if (url === path + '/owner-status') return { status: 'ConfirmedDeceased' }
      if (url === path + '/history') return []
      return page([])
    })
    renderPortal(route, [role])

    const allocated = (await screen.findByText('Di chúc')).closest('li')
    expect(within(allocated).getByText('Nguyễn An')).toBeInTheDocument()
    expect(within(allocated).getByText('Tỷ lệ phân bổ 12,35%')).toBeInTheDocument()
    const legacy = screen.getByText('Ảnh gia đình').closest('li')
    expect(within(legacy).getByText('Trần Bình')).toBeInTheDocument()
    expect(within(legacy).queryByText(/Tỷ lệ phân bổ/)).not.toBeInTheDocument()
  })

  it('yêu cầu OTP rồi gửi biên nhận với tệp', async () => {
    const path = '/beneficiary/handovers/42'
    let receipt = null
    api.getOptional.mockImplementation(async () => receipt)
    api.get.mockImplementation(async (url) => {
      if (url === '/beneficiary/assets') throw Object.assign(new Error('OTP required'), {
        status: 403,
        response: { data: { detail: 'Verify beneficiary identity using OTP first.' } },
      })
      if (url === path) return { handoverId: 42, assetId: 3, status: receipt ? 'Received' : 'Completed' }
      if (url === path + '/documents') return []
      throw new Error(url)
    })
    api.post.mockImplementation(async (url) => {
      if (url === '/beneficiary/otp/request') return { challengeId: 'abc' }
      if (url === '/beneficiary/otp/verify') return { verified: true, validForSeconds: 900 }
      if (url === path + '/receipt') {
        receipt = { receiptId: 6, status: 'Confirmed', confirmedAt: '2026-12-06T00:00:00Z' }
        return receipt
      }
      throw new Error(url)
    })
    renderPortal(path, ['Owner', 'Beneficiary'])
    const user = userEvent.setup()

    expect(await screen.findByRole('heading', { name: 'Xác minh quyền truy cập' })).toBeInTheDocument()
    expectPortalNavigation('Người thụ hưởng', 'Hồ sơ thụ hưởng')
    expect(screen.getByRole('link', { name: 'Chủ sở hữu' })).toHaveAttribute('href', '/owner/vaults')
    await user.click(screen.getByRole('button', { name: 'Gửi mã xác minh' }))
    await user.type(await screen.findByLabelText('Mã xác minh'), '123456')
    await user.click(screen.getByRole('button', { name: 'Xác minh mã' }))
    await user.upload(await screen.findByLabelText('Tệp biên nhận'), new File(['receipt'], 'bien-nhan.pdf', { type: 'application/pdf' }))
    await user.type(screen.getByLabelText('Ghi chú (tùy chọn)'), 'Đã nhận')
    const receiptForm = screen.getByRole('form', { name: 'Xác nhận đã nhận tài sản' })
    const BrowserFormData = FormData
    // user-event exposes uploads via input.files. jsdom builds FormData from a separate internal file list.
    vi.stubGlobal('FormData', class extends BrowserFormData {
      constructor(form) {
        super(form)
        for (const input of form?.querySelectorAll('input[type="file"]') ?? []) {
          if (input.files[0]) this.set(input.name, input.files[0])
        }
      }
    })
    try {
      fireEvent.submit(receiptForm)
    } finally {
      vi.unstubAllGlobals()
    }

    expect(await screen.findByText('Đã xác nhận nhận tài sản.')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith('/beneficiary/otp/verify', { challengeId: 'abc', code: '123456' })
    const [, form] = api.post.mock.calls.find(([url]) => url === path + '/receipt')
    expect(form.get('File').name).toBe('bien-nhan.pdf')
    expect(form.get('Signature').name).toBe('bien-nhan.pdf.sig')
    expect(form.get('Note')).toBe('Đã nhận')
    expect(await screen.findByText('Đã nhận', { selector: '.lv-badge' })).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'Xác nhận đã nhận tài sản' })).not.toBeInTheDocument()
  })

  it.each([
    ['approve', 'Approved'],
    ['reject', 'Rejected'],
    ['request-additional-information', 'Additional_Info'],
  ])('Người xác minh gửi quyết định %s và giao diện cập nhật trạng thái', async (decision, resultStatus) => {
    const path = '/legal/handovers/51'
    let status = 'Pending_Legal'
    api.get.mockImplementation(async (url) => {
      if (url === '/legal/handovers') return page([{ requestId: 51, status, vaultName: 'Két thẩm định' }])
      if (url === path) return {
        request: { requestId: 51, status, documents: [{ documentId: 2, fileName: 'giay-chung-tu.pdf', signatureValid: true }] },
        verification: { status: status === 'Pending_Legal' ? 'Pending' : status },
      }
      if (url === path + '/owner-status') return { status: 'ReportedDeceased' }
      if (url === path + '/history') return []
      if (url === path + '/assets' || url === '/handovers/51/messages') return page([])
      throw new Error(url)
    })
    api.post.mockImplementation(async () => {
      status = resultStatus
      return { status }
    })
    renderPortal('/verifier/handovers', ['LegalVerifier'])
    const user = userEvent.setup()
    await user.click(await screen.findByRole('link', { name: 'Két thẩm định' }))
    expectPortalNavigation('Người thẩm định', 'Hồ sơ thẩm định')
    expect(await screen.findByText('Chữ ký hợp lệ')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Quyết định'), decision)
    if (decision === 'request-additional-information') {
      expect(screen.queryByLabelText('Tệp quyết định (tùy chọn)')).not.toBeInTheDocument()
    }
    await user.type(screen.getByLabelText('Nội dung thẩm định'), 'Kết quả xác minh')
    await user.click(screen.getByRole('button', { name: 'Gửi quyết định thẩm định' }))

    expect(await screen.findByText('Đã lưu quyết định thẩm định.')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith(path + '/' + decision, { comment: 'Kết quả xác minh' })
    expect(screen.queryByRole('form', { name: 'Gửi quyết định thẩm định' })).not.toBeInTheDocument()
  })
})
