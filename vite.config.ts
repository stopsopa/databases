import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { createApi } from './api.ts'

// the backend of the demo (api.ts) mounted in the dev server and in "vite preview"
const api = (): Plugin => ({
  name: 'api',
  configureServer(server) {
    server.middlewares.use(createApi())
  },
  configurePreviewServer(server) {
    server.middlewares.use(createApi())
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), api()],
})
