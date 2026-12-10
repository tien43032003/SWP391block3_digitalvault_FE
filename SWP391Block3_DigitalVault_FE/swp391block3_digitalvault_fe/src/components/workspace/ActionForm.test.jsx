import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActionForm, DocumentFields } from './WorkspaceUi'
import { clearActiveKey, generateKeyPair, importPrivateKey, setActiveKey } from '../../utils/signingKey'

vi.mock('../../api/workspaceApi')

// user-event gắn tệp vào input.files, còn jsdom dựng FormData từ danh sách tệp nội bộ khác: đồng bộ lại cho test
function stubFormDataWithInputFiles() {
  const BrowserFormData = FormData
  vi.stubGlobal('FormData', class extends BrowserFormData {
    constructor(form) {
      super(form)
      for (const input of form?.querySelectorAll('input[type="file"]') ?? []) {
        if (input.files[0]) this.set(input.name, input.files[0])
      }
    }
  })
}

async function submitWithFile(onSubmit) {
  stubFormDataWithInputFiles()
  render(<ActionForm label="Tải lên" onSubmit={onSubmit}><DocumentFields /></ActionForm>)
  await userEvent.upload(screen.getByLabelText('Tệp tài liệu'), new File(['abc'], 'a.txt', { type: 'text/plain' }))
  fireEvent.submit(screen.getByRole('form', { name: 'Tải lên' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  return onSubmit.mock.calls[0][0]
}

describe('ActionForm', () => {
  afterEach(() => {
    clearActiveKey()
    vi.unstubAllGlobals()
  })

  it('submit_ActiveKeyAndFileChosen_PassesFormWithSignature', async () => {
    const { privateKeyPem } = await generateKeyPair()
    setActiveKey(await importPrivateKey(privateKeyPem))

    const form = await submitWithFile(vi.fn().mockResolvedValue(false))

    expect(form.get('Signature').name).toBe('a.txt.sig')
  })

  it('submit_NoActiveKey_PassesFormWithoutSignatureFile', async () => {
    const form = await submitWithFile(vi.fn().mockResolvedValue(false))

    expect(form.get('Signature')?.name ?? '').toBe('')
  })
})
