import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Vercel sets VERCEL=1 during `vite build`. Prefer same-origin /api (see vercel.json rewrite)
  // so a stray VITE_API_BASE_URL on the project cannot embed direct api.* URLs in the bundle.
  define: {
    __ZTP_RELATIVE_API__: JSON.stringify(process.env.VERCEL === '1'),
  },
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
