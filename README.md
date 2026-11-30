# SWP391 Block 3 - Digital Vault (Frontend)

Frontend của dự án Digital Vault, xây dựng bằng React và Vite.

- Repo backend: https://github.com/tien43032003/SWP391block3_digitalvault_BE

## Yêu cầu

- Node.js 20.19 trở lên hoặc 22.12 trở lên (Vite 8 yêu cầu)
- npm

## Cấu trúc thư mục

```
SWP391Block3_DigitalVault_FE/swp391block3_digitalvault_fe/
├── public/       # File tĩnh
├── src/
│   ├── api/          # Axios instance và các hàm gọi API tới backend
│   ├── components/   # Component dùng lại
│   ├── pages/        # Trang theo từng vai trò
│   ├── hooks/        # Custom hooks
│   ├── contexts/     # React context (auth...)
│   ├── utils/        # Hàm tiện ích (tokenStorage...)
│   └── test/         # Helper dùng chung cho test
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
VITE_API_BASE_URL=/api
VITE_PROXY_TARGET=http://localhost:5140
```

- `VITE_API_BASE_URL`: đường dẫn gốc Axios gọi, giữ `/api`.
- `VITE_PROXY_TARGET`: địa chỉ BE mà Vite chuyển tiếp `/api` tới. Đổi nếu BE chạy ở cổng khác.

Biến trong Vite phải bắt đầu bằng `VITE_` mới được đọc vào code. File `.env` không được commit lên Git.

## Cách gọi API

FE gọi `/api/...` trên chính cổng của mình (53499), Vite dev server chuyển tiếp sang BE. Nhờ vậy trình duyệt coi như cùng một origin và không bị chặn CORS:

```
Trình duyệt → http://localhost:53499/api/... → (Vite proxy) → BE http://localhost:5140/api/...
```

Trong code chỉ cần dùng `axiosClient` và viết đường dẫn không có tiền tố `/api`, ví dụ `axiosClient.get('/health')`. Khi chạy BE, nhớ chạy trước BE rồi mới `npm run dev`.

## Công nghệ

React 19, Vite, React Router, Axios, Bootstrap 5 và React-Bootstrap. Test bằng Vitest, React Testing Library và MSW.

## Scripts

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` | Build bản production |
| `npm test` | Chạy toàn bộ test một lần (Vitest) |
| `npm run test:watch` | Chạy test ở chế độ theo dõi |
| `npm run lint` | Kiểm tra code bằng ESLint |
| `npm run preview` | Xem thử bản build |

## Quy tắc làm việc nhóm

- Không push trực tiếp lên nhánh `main`.
- Mỗi người làm việc trên nhánh riêng, ví dụ `feature/login` hoặc `fix/cart-bug`.
- Mở Pull Request để nhóm review trước khi merge vào `main`.
