# DigitalVault Frontend

Chạy FE bằng Node.js 24.15+ trong thư mục chứa package.json.

    npm install
    npm run dev

Vite phục vụ FE tại http://localhost:53499 và chuyển tiếp /api đến BE. Mặc định proxy trỏ vào http://localhost:5131. Để dùng BE được cung cấp cùng Swagger, đặt trong .env:

    VITE_API_BASE_URL=/api
    VITE_PROXY_TARGET=https://vault-owner-be.huydevops.id.vn

Đăng nhập rồi chọn **Trang của tôi**. Nếu tài khoản có nhiều vai trò, dùng các nút chuyển khu vực ở đầu trang. Người thụ hưởng cần mã OTP riêng để mở hồ sơ và tài sản.

Chat trong chi tiết hồ sơ dùng SignalR. Khi chạy Vite, để trống `VITE_HUB_URL` để proxy `/hubs/chat` sang BE. Bản production mặc định kết nối tới `https://legacyvault-be.onrender.com/hubs/chat`. Khi dùng BE khác, đặt `VITE_HUB_URL` thành URL hub của BE đó lúc build và thêm origin FE vào `Cors:Origins` của BE.

Chạy kiểm tra bằng npm run lint, npm test và npm run build.
