import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Local API by default. Set API_PROXY=https://royal-lush-api.vercel.app to test against the live backend.
const apiTarget = process.env.API_PROXY ?? 'http://127.0.0.1:4000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/v1': { target: apiTarget, changeOrigin: true },
    },
  },
})
