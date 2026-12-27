import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
if (env.VERCEL) {
  const api = new URL(env.VITE_API_URL || "http://localhost");
  if (["localhost", "127.0.0.1", "[::1]"].includes(api.hostname) || api.protocol !== "https:" || !/^\/api\/?$/.test(api.pathname) || api.search || api.hash || api.username || api.password) {
    throw new Error("VITE_API_URL cần có dạng https://ten-backend/api");
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
