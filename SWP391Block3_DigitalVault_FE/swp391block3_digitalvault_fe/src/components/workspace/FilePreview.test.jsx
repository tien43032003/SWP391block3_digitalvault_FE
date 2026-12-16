import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileField, FilePreviewModal } from './FilePreview'

describe('FilePreviewModal', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:xem-truoc')
    URL.revokeObjectURL = vi.fn()
  })

  it('render_TextFile_ShowsItsContent', async () => {
    render(<FilePreviewModal file={new File(['xin chào'], 'ghi-chu.txt', { type: 'text/plain' })} onClose={() => {}} />)

    expect(screen.getByRole('dialog', { name: 'ghi-chu.txt' })).toBeInTheDocument()
    expect(await screen.findByText('xin chào')).toBeInTheDocument()
  })

  it('render_ImageFile_ShowsImage', () => {
    render(<FilePreviewModal file={new File(['x'], 'anh.png', { type: 'image/png' })} onClose={() => {}} />)

    expect(screen.getByRole('img', { name: 'anh.png' })).toHaveAttribute('src', 'blob:xem-truoc')
  })

  it('render_PdfFile_ShowsEmbeddedViewer', () => {
    render(<FilePreviewModal file={new File(['x'], 'so.pdf', { type: 'application/pdf' })} onClose={() => {}} />)

    expect(screen.getByTitle('Xem trước so.pdf')).toHaveAttribute('src', 'blob:xem-truoc')
  })

  it('render_UnsupportedFile_ShowsNotice', () => {
    render(<FilePreviewModal file={new File(['x'], 'a.zip', { type: 'application/zip' })} onClose={() => {}} />)

    expect(screen.getByText(/Không xem trước được/)).toBeInTheDocument()
  })

  it('close_ButtonOrEscape_CallsOnClose', async () => {
    const onClose = vi.fn()
    render(<FilePreviewModal file={new File(['x'], 'a.txt', { type: 'text/plain' })} onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('unmount_ImageFile_RevokesObjectUrl', () => {
    const { unmount } = render(<FilePreviewModal file={new File(['x'], 'anh.png', { type: 'image/png' })} onClose={() => {}} />)

    unmount()

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:xem-truoc')
  })
})

describe('FileField', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:xem-truoc')
    URL.revokeObjectURL = vi.fn()
  })

  it('render_NoFileChosen_HasNoPreviewButton', () => {
    render(<FileField label="Tệp tài liệu" name="File" />)

    expect(screen.queryByRole('button', { name: /Xem trước/ })).not.toBeInTheDocument()
  })

  it('preview_AfterChoosingFile_OpensModalWithContent', async () => {
    render(<FileField label="Tệp tài liệu" name="File" />)

    await userEvent.upload(screen.getByLabelText('Tệp tài liệu'), new File(['noi dung'], 'a.txt', { type: 'text/plain' }))
    await userEvent.click(screen.getByRole('button', { name: 'Xem trước a.txt' }))

    expect(await screen.findByText('noi dung')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('preview_MultipleFiles_OffersButtonForEachFile', async () => {
    render(<FileField label="Giấy tờ" name="File" multiple />)

    await userEvent.upload(screen.getByLabelText('Giấy tờ'), [
      new File(['1'], 'a.txt', { type: 'text/plain' }), new File(['2'], 'b.txt', { type: 'text/plain' }),
    ])

    expect(screen.getByRole('button', { name: 'Xem trước a.txt' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xem trước b.txt' })).toBeInTheDocument()
  })

  it('reset_FormReset_ClearsPreviewButtons', async () => {
    const { container } = render(<form><FileField label="Tệp tài liệu" name="File" /></form>)
    await userEvent.upload(screen.getByLabelText('Tệp tài liệu'), new File(['1'], 'a.txt', { type: 'text/plain' }))

    container.querySelector('form').reset()

    expect(await screen.findByLabelText('Tệp tài liệu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Xem trước/ })).not.toBeInTheDocument()
  })
})
