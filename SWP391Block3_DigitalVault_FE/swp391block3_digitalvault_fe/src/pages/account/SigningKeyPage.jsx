import { Page } from '../../components/workspace/WorkspaceUi'
import SigningKeyPanel from './SigningKeyPanel'

export default function SigningKeyPage() {
  return (
    <Page kicker="Bảo mật" title="Khóa ký số">
      <SigningKeyPanel />
    </Page>
  )
}
