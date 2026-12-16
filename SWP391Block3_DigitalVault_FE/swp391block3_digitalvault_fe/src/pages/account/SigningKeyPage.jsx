import { useState } from 'react'
import SignedModal from '../../components/SignedModal'
import { Page } from '../../components/workspace/WorkspaceUi'
import SigningKeyPanel from './SigningKeyPanel'

export default function SigningKeyPage() {
  const [justSigned, setJustSigned] = useState(false)
  return (
    <Page kicker="Bảo mật" title="Khóa ký số">
      <SigningKeyPanel onLoaded={() => setJustSigned(true)} />
      {justSigned && <SignedModal onClose={() => setJustSigned(false)} />}
    </Page>
  )
}
