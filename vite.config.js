import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import resume from './api/resume.js'

// serves /api/resume locally, the way Vercel does on the live site
const api = {
  name: 'local-api',
  configureServer: (server) => void server.middlewares.use('/api/resume', resume),
  configurePreviewServer: (server) => void server.middlewares.use('/api/resume', resume),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), api],
})
