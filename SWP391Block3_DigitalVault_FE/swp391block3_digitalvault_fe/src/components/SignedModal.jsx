import { useId } from 'react'
import { Modal } from 'react-bootstrap'

// Thông báo ký số thành công. container giữ modal trong khung cổng để dùng được biến màu
export default function SignedModal({ onClose }) {
  const id = useId()
  return (
    <Modal show centered animation={false} onHide={onClose} aria-labelledby={id} container={() => document.querySelector('.lv-portal') ?? document.body}>
      <div className="lv-app lv-modal lv-signed-modal">
        <h2 id={id}>Bạn đã ký số</h2>
        <p>Khóa ký đã được nạp. Tệp bạn tải lên từ giờ sẽ được ký tự động.</p>
        <button type="button" className="lv-btn lv-gold" onClick={onClose}>Đóng</button>
      </div>
    </Modal>
  )
}
