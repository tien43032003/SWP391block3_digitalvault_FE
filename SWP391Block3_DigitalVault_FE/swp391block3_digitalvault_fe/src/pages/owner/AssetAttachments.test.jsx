import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ownerApi from '../../api/ownerApi'
import * as workspaceApi from '../../api/workspaceApi'
import AssetForm from './AssetForm'
import { createAssetWithFiles } from './createAssetWithFiles'
import { clearActiveKey, generateKeyPair, importPrivateKey, setActiveKey } from '../../utils/signingKey'

vi.mock('../../api/ownerApi')
vi.mock('../../api/workspaceApi')

const setup = async (type) => {
  const onSubmit = vi.fn().mockResolvedValue(true)
  const user = userEvent.setup()
  render(<AssetForm withAttachments initial={{ vaultId: 3 }} onSubmit={onSubmit} onCancel={() => {}} />)
  await user.type(screen.getByLabelText('Tên tài sản'), 'Của tôi')
  await user.selectOptions(screen.getByLabelText('Loại tài sản'), type)
  return { user, onSubmit }
}
const save = (user) => user.click(screen.getByRole('button', { name: 'Lưu tài sản' }))

describe('AssetForm theo loại tài sản', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.listAssetTypes.mockResolvedValue([])
  })

  it.each([
    ['SafeCode', ['Vị trí két', 'Mã mở két', 'Hướng dẫn mở']],
    ['DigitalKey', ['Dùng cho thiết bị/dịch vụ nào', 'Khóa', 'Mã khôi phục']],
    ['SocialAccount', ['Nền tảng', 'Tên đăng nhập', 'Mật khẩu', 'Mã dự phòng', 'Lời dặn (giữ, xóa hay tưởng niệm)']],
    ['Photo', ['Mô tả bộ ảnh', 'Tệp ảnh (chọn được nhiều)']],
    ['Diary', ['Giai đoạn', 'Ghi chú', 'Nội dung', 'Hoặc tải tệp nhật ký']],
    ['Will', ['Ngày lập', 'Nơi giữ bản gốc', 'Tệp bản di chúc']],
    ['Memento', ['Câu chuyện về kỷ vật', 'Nơi cất giữ', 'Ảnh kỷ vật']],
  ])('render_Type%s_ShowsItsOwnFields', async (type, labels) => {
    await setup(type)

    for (const label of labels) expect(screen.getByLabelText(label)).toBeInTheDocument()
    expect(screen.getByLabelText('Giấy tờ kèm theo (không bắt buộc)')).toBeInTheDocument()
  })

  it('submit_SecretFields_GoIntoTextFileNotDescription', async () => {
    const { user, onSubmit } = await setup('SocialAccount')
    await user.type(screen.getByLabelText('Nền tảng'), 'Zalo')
    await user.type(screen.getByLabelText('Mật khẩu'), 'bi-mat-123')
    await user.type(screen.getByLabelText('Nhập lại mật khẩu'), 'bi-mat-123')

    await save(user)

    const [values, files] = onSubmit.mock.calls[0]
    expect(values.description).toBe('Nền tảng: Zalo')
    expect(files.map((file) => [file.name, file.type])).toEqual([['noi-dung-bao-mat.txt', 'text/plain']])
    expect(await files[0].text()).toBe('Mật khẩu:\nbi-mat-123\n')
  })

  it.each([
    ['SafeCode', 'Mã mở két', 'Nhập lại mã mở két'],
    ['DigitalKey', 'Khóa', 'Nhập lại khóa'],
    ['SocialAccount', 'Mật khẩu', 'Nhập lại mật khẩu'],
  ])('submit_%sConfirmationDiffers_ShowsErrorAndDoesNotSubmit', async (type, label, confirmLabel) => {
    const { user, onSubmit } = await setup(type)
    await user.type(screen.getByLabelText(label), 'bi-mat-123')
    await user.type(screen.getByLabelText(confirmLabel), 'bi-mat-124')

    await save(user)

    expect(screen.getByRole('alert')).toHaveTextContent('Nhập lại không khớp')
    expect(screen.getByLabelText(confirmLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('toggle_EyeButton_ShowsAndHidesThePassword', async () => {
    const { user } = await setup('SocialAccount')
    const input = screen.getByLabelText('Mật khẩu')
    expect(input).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
    expect(input).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it.each([
    ['SocialAccount', 'Nền tảng', 'Mật khẩu'],
    ['Memento', 'Nơi cất giữ', 'Ảnh kỷ vật'],
    ['Will', 'Ngày lập', 'Tệp bản di chúc'],
  ])('render_Type%s_PutsNameOnTopTwoColumnsAndAttachmentsBelow', async (type, plainLabel, secretLabel) => {
    await setup(type)

    const columns = screen.getByRole('form').querySelectorAll('.lv-asset-column')
    expect(columns).toHaveLength(2)
    expect(columns[0]).toContainElement(screen.getByLabelText(plainLabel))
    expect(columns[1]).toContainElement(screen.getByLabelText(secretLabel))
    for (const column of columns) {
      expect(column).not.toContainElement(screen.getByLabelText('Tên tài sản'))
      expect(column).not.toContainElement(screen.getByLabelText('Giấy tờ kèm theo (không bắt buộc)'))
    }
  })

  it('submit_ChosenFiles_AreSentWithoutTextFile', async () => {
    const { user, onSubmit } = await setup('Will')
    const will = new File(['x'], 'di-chuc.pdf', { type: 'application/pdf' })
    const proof = new File(['y'], 'giay.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Tệp bản di chúc'), will)
    await user.upload(screen.getByLabelText('Giấy tờ kèm theo (không bắt buộc)'), proof)

    await save(user)

    expect(onSubmit.mock.calls[0][1]).toEqual([will, proof])
  })

  it('preview_ChosenAttachment_OpensModalWithItsContent', async () => {
    const { user } = await setup('Will')
    await user.upload(screen.getByLabelText('Giấy tờ kèm theo (không bắt buộc)'), new File(['noi dung di chuc'], 'di-chuc.txt', { type: 'text/plain' }))

    await user.click(screen.getByRole('button', { name: 'Xem trước di-chuc.txt' }))

    expect(await screen.findByText('noi dung di chuc')).toBeInTheDocument()
  })

  it('preview_SecretFields_ShowsTheGeneratedTextFile', async () => {
    const { user } = await setup('SocialAccount')
    await user.type(screen.getByLabelText('Mật khẩu'), 'bi-mat-123')

    await user.click(screen.getByRole('button', { name: 'Xem trước nội dung bảo mật' }))

    expect(await screen.findByText(/bi-mat-123/)).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'noi-dung-bao-mat.txt' })).toBeInTheDocument()
  })

  it('preview_NoSecretFilled_HasNoSecretPreviewButton', async () => {
    await setup('SocialAccount')

    expect(screen.queryByRole('button', { name: 'Xem trước nội dung bảo mật' })).not.toBeInTheDocument()
  })

  it('submit_FileOver10Mb_ShowsErrorAndDoesNotSubmit', async () => {
    const { user, onSubmit } = await setup('Will')
    const big = new File(['x'], 'to.pdf', { type: 'application/pdf' })
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 })
    await user.upload(screen.getByLabelText('Giấy tờ kèm theo (không bắt buộc)'), big)

    await save(user)

    expect(screen.getByText(/to\.pdf/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('createAssetWithFiles', () => {
  const values = { vaultId: 3, name: 'Của tôi', type: 'Will', description: null }
  const files = [new File(['a'], 'a.pdf', { type: 'application/pdf' }), new File(['b'], 'b.pdf', { type: 'application/pdf' })]

  beforeEach(() => {
    vi.resetAllMocks()
    ownerApi.createAsset.mockResolvedValue({ assetId: 19 })
    workspaceApi.fileForm.mockImplementation((fields) => fields)
  })

  it('create_WithFiles_UploadsEachToNewAsset', async () => {
    const result = await createAssetWithFiles(values, files)

    expect(workspaceApi.post.mock.calls).toEqual([
      ['/owner/assets/19/documents', { File: files[0] }],
      ['/owner/assets/19/documents', { File: files[1] }],
    ])
    expect(result.failed).toEqual([])
  })

  it('create_ActiveSigningKey_SendsSignatureWithEachFile', async () => {
    setActiveKey(await importPrivateKey((await generateKeyPair()).privateKeyPem))

    await createAssetWithFiles(values, files)

    const bodies = workspaceApi.post.mock.calls.map(([, body]) => body)
    expect(bodies.map((body) => body.Signature.name)).toEqual(['a.pdf.sig', 'b.pdf.sig'])
    clearActiveKey()
  })

  it('create_UploadFails_KeepsAssetAndReportsFileName', async () => {
    workspaceApi.post.mockRejectedValueOnce(new Error('400')).mockResolvedValue({})

    const result = await createAssetWithFiles(values, files)

    expect(result).toEqual({ asset: { assetId: 19 }, failed: ['a.pdf'] })
  })
})
