import { defineConfig } from 'vite'

export default defineConfig({
  server: { proxy: { '/api': 'https://backend-olive-one-37.vercel.app/' } }
})
