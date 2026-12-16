import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Ô mật khẩu có nút mắt để ẩn/hiện
export default function PasswordInput({ id, label, ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="lv-password">
      <input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" maxLength={1000} {...props} />
      <button type="button" className="lv-btn lv-ghost" aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`} aria-controls={id} onClick={() => setVisible(!visible)}>
        <Icon size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
