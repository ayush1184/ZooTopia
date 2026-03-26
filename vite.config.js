import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        // Force IPv4 localhost so requests reach Docker's mapped API port
        // instead of any IPv6-only local process bound on ::1:3001.
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
})
