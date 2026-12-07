import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// حسابدار همیار ERP — Vite/Vitest config (ADR-013). هیچ مقدار استایل اینجا تعریف نمی‌شود.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: false,
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
