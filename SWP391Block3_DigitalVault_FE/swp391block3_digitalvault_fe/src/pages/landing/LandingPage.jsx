import { usePreferences } from '../../hooks/usePreferences'
import AuditSection from './AuditSection'
import FaqSection from './FaqSection'
import FinalCta from './FinalCta'
import HeroSection from './HeroSection'
import LandingFooter from './LandingFooter'
import LandingHeader from './LandingHeader'
import LifecycleSection from './LifecycleSection'
import ProblemSection from './ProblemSection'
import RolesSection from './RolesSection'
import './landing.css'

// Trang chủ giới thiệu LegacyVault
function LandingPage() {
  const { motionOff, highContrast, toggleMotion, toggleContrast } = usePreferences()

  return (
    <div className="lv-page">
      <LandingHeader />
      <main>
        <HeroSection motionOff={motionOff} />
        <ProblemSection motionOff={motionOff} />
        <RolesSection motionOff={motionOff} />
        <LifecycleSection motionOff={motionOff} />
        <AuditSection motionOff={motionOff} />
        <FaqSection motionOff={motionOff} />
        <FinalCta motionOff={motionOff} />
      </main>
      <LandingFooter
        motionOff={motionOff}
        highContrast={highContrast}
        onToggleMotion={toggleMotion}
        onToggleContrast={toggleContrast}
      />
    </div>
  )
}

export default LandingPage
