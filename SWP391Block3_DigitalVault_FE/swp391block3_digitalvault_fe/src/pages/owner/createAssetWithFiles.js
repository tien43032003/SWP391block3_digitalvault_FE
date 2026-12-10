import * as ownerApi from '../../api/ownerApi'
import { fileForm, post } from '../../api/workspaceApi'
import { signatureFor } from '../../utils/signingKey'

// Tạo tài sản rồi tải từng tệp. Tệp lỗi thì vẫn giữ tài sản, trả tên tệp để người dùng tải lại
export async function createAssetWithFiles(values, files = []) {
  const asset = await ownerApi.createAsset(values)
  const failed = []
  for (const file of files) {
    try {
      await post(`/owner/assets/${asset.assetId}/documents`, fileForm({ File: file, Signature: await signatureFor(file) }))
    } catch {
      failed.push(file.name)
    }
  }
  return { asset, failed }
}
