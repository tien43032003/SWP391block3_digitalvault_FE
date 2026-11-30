# SWP391 Block 3 - Digital Vault (Frontend)

Frontend của dự án Digital Vault, xây dựng bằng React và Vite.

- Repo backend: [LINK_REPO_BE]

## Yêu cầu

- Node.js 20.19 trở lên hoặc 22.12 trở lên (Vite 8 yêu cầu)
- npm

## Cấu trúc thư mục

```
SWP391Block3_DigitalVault_FE/swp391block3_digitalvault_fe/
├── api/          # Hàm gọi API tới backend
├── public/       # File tĩnh
├── src/          # Mã nguồn React
├── package.json
└── vite.config.js
```

## Cài đặt và chạy

```bash
cd SWP391Block3_DigitalVault_FE/swp391block3_digitalvault_fe
npm install
npm run dev
```

Ứng dụng chạy tại http://localhost:53499

## Biến môi trường

Tạo file `.env` trong thư mục `swp391block3_digitalvault_fe` (sao chép từ `.env.example`):

```
VITE_API_URL=http://localhost:<port-backend>
```

Biến trong Vite phải bắt đầu bằng `VITE_` mới được đọc vào code. File `.env` không được commit lên Git.

## Scripts

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build bản production |
| `npm run lint` | Kiểm tra code bằng ESLint |
| `npm run preview` | Xem thử bản build |

## Quy tắc làm việc nhóm

- Không push trực tiếp lên nhánh `main`.
- Mỗi người làm việc trên nhánh riêng, ví dụ `feature/login` hoặc `fix/cart-bug`.
- Mở Pull Request để nhóm review trước khi merge vào `main`.
