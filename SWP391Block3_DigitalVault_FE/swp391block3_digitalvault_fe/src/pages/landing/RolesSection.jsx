import Reveal from '../../components/Reveal'
import { ROLES } from './content'

// Ba thẻ vai trò phẳng; rê chuột thì nghiêng nhẹ (do CSS xử lý)
function RolesSection({ motionOff }) {
  return (
    <section className="lv-roles" id="roles">
      <div className="lv-wrap">
        <Reveal className="lv-head" motionOff={motionOff}>
          <div className="lv-kicker">Vai trò</div>
          <h2>Mỗi người một trách nhiệm rõ ràng</h2>
        </Reveal>
        <div className="lv-cols">
          {ROLES.map((role) => (
            <Reveal as="article" key={role.key} className="lv-role-card" motionOff={motionOff}>
              <small>{role.key}</small>
              <h3>{role.title}</h3>
              <p>{role.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default RolesSection
