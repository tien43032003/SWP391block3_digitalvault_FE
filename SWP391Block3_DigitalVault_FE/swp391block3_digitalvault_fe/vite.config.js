import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import plugin from '@vitejs/plugin-react';

// https://vitejs.dev/config/
// Cấu hình Vite: proxy /api sang BE để gọi cùng origin khi chạy dev, không phải cấu hình CORS
export default defineConfig(({ mode }) => {
    // '.' là thư mục chạy lệnh (chứa file .env), tránh dùng biến Node 'process' để ESLint không báo lỗi
    const env = loadEnv(mode, '.', '');
    return {
        plugins: [plugin()],
        server: {
            port: 53499,
            proxy: {
                '/api': {
                    // Địa chỉ BE (xem .env.example). Mặc định là profile http của DigitalVault.API
                    target: env.VITE_PROXY_TARGET || 'http://localhost:5131',
                    changeOrigin: true,
                    // Cho phép BE dùng chứng chỉ tự ký của dotnet dev-certs khi target là https
                    secure: false,
                },
                // Hub chat realtime (SignalR): cần ws để WebSocket đi qua proxy khi chạy dev
                '/hubs': {
                    target: env.VITE_PROXY_TARGET || 'http://localhost:5131',
                    changeOrigin: true,
                    secure: false,
                    ws: true,
                },
            },
        },
        // Cấu hình Vitest: chạy test trong môi trường jsdom
        test: {
            environment: 'jsdom',
            // Origin giả lập của trang trong test; request '/api/...' được gửi tới đây
            environmentOptions: { jsdom: { url: 'http://localhost:5000' } },
            globals: true,
            setupFiles: './src/setupTests.js',
        },
    };
});
