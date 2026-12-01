import Reveal from '../../components/Reveal'
import { ROLES } from './content'

// Họa tiết nét vàng mảnh cho từng thẻ vai trò (trang trí, không mang nội dung)
const ART = {
  Executor: (
    <g opacity=".7" strokeWidth=".8">
      <circle cx="150" cy="220" r="46" />
      <circle cx="150" cy="220" r="82" />
      <circle cx="150" cy="220" r="118" strokeDasharray="2 9" />
      <circle cx="150" cy="220" r="150" />
      <path d="M150 70v300M0 220h300" strokeWidth=".5" opacity=".5" />
    </g>
  ),
  Verifier: (
    <g opacity=".7" strokeWidth=".8">
      <path d="M150 90l110 130-110 130L40 220z" />
      <path d="M150 130l80 90-80 90-80-90z" />
      <path d="M150 170l50 50-50 50-50-50z" />
      <path d="M150 40v360" opacity=".5" />
    </g>
  ),
  Beneficiary: (
    <g opacity=".7" strokeWidth=".8">
      <path d="M10 380a140 140 0 01280 0" />
      <path d="M40 380a110 110 0 01220 0" />
      <path d="M70 380a80 80 0 01160 0" />
      <path d="M100 380a50 50 0 01100 0" />
      <path d="M0 380h300" opacity=".5" />
      <circle cx="150" cy="150" r="3" fill="#E2C29A" />
    </g>
  ),
}

// Ba cột cao so le nhau; hiệu ứng parallax do CSS và lớp .lv-col xử lý
function RolesSection({ motionOff }) {
  return (
    <section className="lv-roles" id="roles">
      <div className="lv-wrap">
        <Reveal className="lv-head" motionOff={motionOff}>
          <div className="lv-kicker">Vai trò</div>
          <h2>Mỗi người một trách nhiệm rõ ràng</h2>
        </Reveal>
        <div className="lv-cols">
          {ROLES.map((role, i) => (
            <div key={role.key} className={`lv-col lv-col-${i + 1}`}>
              <Reveal as="article" className={`lv-role-card lv-art-${i + 1}`} motionOff={motionOff}>
                <svg viewBox="0 0 300 560" fill="none" stroke="#E2C29A" aria-hidden="true">
                  {ART[role.key]}
                </svg>
                <div className="lv-txt">
                  <small>{role.key}</small>
                  <h3>{role.title}</h3>
                  <p>{role.text}</p>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default RolesSection
