import Reveal from '../../components/Reveal'
import { FAQS } from './content'

// Câu hỏi thường gặp dùng thẻ details gốc của HTML nên hỗ trợ bàn phím và trình đọc màn hình sẵn
function FaqSection({ motionOff }) {
  return (
    <section className="lv-faq" id="faq">
      <div className="lv-wrap lv-faq-grid">
        <Reveal motionOff={motionOff}>
          <div className="lv-kicker">Hỏi đáp</div>
          <h2>Câu hỏi thường gặp</h2>
        </Reveal>
        <Reveal motionOff={motionOff}>
          {FAQS.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export default FaqSection
