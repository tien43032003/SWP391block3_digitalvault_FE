import { Field } from '../../components/workspace/WorkspaceUi'

export default function AssetFields({ asset }) {
  return (
    <>
      <Field label="Tên tài sản" name="name" defaultValue={asset?.name} maxLength={100} required />
      <Field label="Loại tài sản (ví dụ Email, Cloud, Document)" name="type" defaultValue={asset?.type} maxLength={50} pattern="[ -~]+" required />
      <Field label="Mô tả" name="description" as="textarea" defaultValue={asset?.description ?? ''} maxLength={4000} rows={3} />
    </>
  )
}
