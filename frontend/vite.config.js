import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { buildFrontendSecurityHeaders } from './securityHeaders.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.VITE_BACKEND_URL || ''

  return {
    plugins: [react()],
    server: {
      headers: buildFrontendSecurityHeaders({ isDev: true, backendUrl }),
    },
    preview: {
      headers: buildFrontendSecurityHeaders({ isDev: false, backendUrl }),
    },
  }
})
