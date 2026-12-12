import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { createApi } from './api.ts'

// The pages of the build: the home page (index.html) and one static page per demo (<slug>/index.html, the
// slug is the one in DEMOS of src/demo/Demos.tsx). A new demo has to be added here too
const DEMOS = ['disk', 'wc', 'stars', 'wc-custom', 'colors']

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
  // relative addresses of everything in the build: ./dist works from any directory of any host
  // (https://<user>.github.io/<repository>/ of GitHub Pages too), with no configuration
  base: './',
  plugins: [react(), api()],
  build: {
    rollupOptions: {
      input: ['index.html', ...DEMOS.map((slug) => `${slug}/index.html`)],
    },
  },
})
