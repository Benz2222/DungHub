import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const api = 'http://localhost:5080'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    proxy: { '/api': api, '/hangfire': api },
  },
  // Inlined fonts would be data: URLs, which the Content-Security-Policy blocks.
  build: { assetsInlineLimit: 0 },
  test: { environment: 'jsdom', restoreMocks: true },
})
