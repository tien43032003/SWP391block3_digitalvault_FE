import { useLayoutContext } from '../../hooks/useLayoutContext'
import AuditSection from './AuditSection'
import FaqSection from './FaqSection'
import FinalCta from './FinalCta'
import HeroSection from './HeroSection'
import LifecycleSection from './LifecycleSection'
import ProblemSection from './ProblemSection'
import RolesSection from './RolesSection'

// Nội dung trang chủ LegacyVault. Header, footer và thẻ <main> do PublicLayout cấp
function LandingPage() {
  const { motionOff } = useLayoutContext()

  return (
    <>
      <HeroSection motionOff={motionOff} />
      <ProblemSection motionOff={motionOff} />
      <RolesSection motionOff={motionOff} />
      <LifecycleSection motionOff={motionOff} />
      <AuditSection motionOff={motionOff} />
      <FaqSection motionOff={motionOff} />
      <FinalCta motionOff={motionOff} />
    </>
  )
}

export default LandingPage
