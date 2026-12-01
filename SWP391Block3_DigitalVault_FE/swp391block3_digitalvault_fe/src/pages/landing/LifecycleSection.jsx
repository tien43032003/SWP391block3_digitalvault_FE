import Reveal from '../../components/Reveal'
import { LIFECYCLE } from './content'

// Khối nền kem champagne tương phản với các phần tối, trình bày vòng đời hồ sơ bàn giao
function LifecycleSection({ motionOff }) {
  return (
    <section className="lv-cream" id="lifecycle">
      <div className="lv-wrap lv-center">
        <Reveal className="lv-kicker" motionOff={motionOff}>
          Vòng đời hồ sơ
        </Reveal>
        <Reveal as="h2" motionOff={motionOff}>
          Mỗi hồ sơ bàn giao đều có người chịu trách nhiệm và để lại dấu vết.
        </Reveal>
        <Reveal motionOff={motionOff}>
          <a className="lv-link" href="#faq">
            Xem câu hỏi thường gặp
          </a>
        </Reveal>
        <Reveal as="ol" className="lv-tl" motionOff={motionOff}>
          {LIFECYCLE.map((state) => (
            <li key={state.title} className="lv-st">
              <b>{state.title}</b>
              <span>{state.text}</span>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export default LifecycleSection
