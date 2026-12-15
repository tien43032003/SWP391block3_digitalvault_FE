// Thông báo sau khi BE gửi giấy tờ (zip có mật khẩu) về email của người dùng
export function deliveryNotice({ zipFileName, sentTo, signatureValid }) {
  const base = `Đã gửi tệp ${zipFileName} tới ${sentTo}. Hãy lấy mật khẩu giải nén trong chính email đó.`
  return signatureValid === false ? `${base} Lưu ý: chữ ký số của tài liệu không hợp lệ.` : base
}
