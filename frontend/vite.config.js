import { defineConfig } from 'vite'

export default defineConfig({
  // Local development only. Vercel uses the rewrites in vercel.json.
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } }
})
