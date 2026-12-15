import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const proxy = { '/api': `http://127.0.0.1:${process.env.AUTH_PORT || 8787}` }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: Number(process.env.PORT) || 4000, host: true, proxy },
  preview: { proxy },
})
