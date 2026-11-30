import { defineConfig } from 'vitest/config';
import plugin from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [plugin()],
    server: {
        port: 53499,
    },
    // Cấu hình Vitest: chạy test trong môi trường jsdom
    test: {
        environment: 'jsdom',
        // Origin giả lập trùng với API trong test để jsdom không chặn request vì CORS
        environmentOptions: { jsdom: { url: 'http://localhost:5000' } },
        globals: true,
        setupFiles: './src/setupTests.js',
    },
})
