import { useId } from 'react'
import { Modal } from 'react-bootstrap'

// Hộp thoại chung của khu Owner. container giữ modal trong .lv-owner để dùng được biến màu
function OwnerModal({ title, error, size, onClose, children }) {
  const id = useId()
  return (
    <Modal show centered size={size} animation={false} onHide={onClose} aria-labelledby={id} container={() => document.querySelector('.lv-owner') ?? document.body}>
      <div className="lv-app lv-modal">
        <div className="lv-modal-head">
          <h2 id={id}>{title}</h2>
          <button type="button" aria-label="Đóng hộp thoại" onClick={onClose}>
            ×
          </button>
        </div>
        {error && (
          <div className="lv-alert" role="alert">
            {error}
          </div>
        )}
        {children}
      </div>
    </Modal>
  )
}

export default OwnerModal
