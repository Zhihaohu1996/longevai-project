import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The API runs as a separate process in dev (Fastify on :3001). Proxying /api
// through Vite keeps the browser SAME-ORIGIN, so the httpOnly auth cookies work
// with no CORS — exactly the topology nginx gives us in production.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
})
