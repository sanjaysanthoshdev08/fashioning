import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5175,
    strictPort: true,
    // The browser talks only to the Vite dev server; /api is forwarded to the backend.
    // Same origin means the refresh-token cookie works without any CORS setup.
    proxy: {
      '/api': 'http://localhost:8082',
    },
  },
  preview: {
    port: 5175,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
