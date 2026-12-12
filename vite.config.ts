import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { createApi } from './api.ts'

// The pages of the build: the home page (index.html) and one static page per demo (<slug>/index.html, the
// slug is the one in DEMOS of src/demo/Demos.tsx). A new demo has to be added here too
const CSS_DEMOS = ['page', 'string', 'sheet', 'inline', 'fetch', 'module']

const DEMOS = [
  'disk',
  'wc',
  'stars',
  'wc-custom',
  'colors',
  // the two variants, variant="comfortable" (src/demo/variant/), for the web component and for React
  'variant-wc',
  'variant-react',
  // the css demos (src/demo/css/): one page per technique, for the web component and for React
  ...CSS_DEMOS.map((name) => `css-wc-${name}`),
  ...CSS_DEMOS.map((name) => `css-react-${name}`),
]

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
  server: {
    watch: {
      // __linked/ holds symlinks to other repositories (ai linkrepo): the watcher follows symlinks, without this it crawls all of them. build/ and cdn/ are products of the build
      ignored: ['**/__linked/**', '**/build/**', '**/cdn/**'],
      // __linked/ holds symlinks to other repositories (linkrepo, ignored by git), which link further ones:
      // the watcher follows symlinks, so without this it crawls all of them (node at 140% of cpu, gigabytes
      // of memory, every request waiting hundreds of ms). build/ and cdn/ are products of the build
      
    },
  },
  build: {
    rollupOptions: {
      input: ['index.html', ...DEMOS.map((slug) => `${slug}/index.html`)],
    },
  },
})
