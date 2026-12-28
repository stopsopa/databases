import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The build of the PWA (pwa/), a project of its own: its root is this directory, its static files are
// pwa/public/, and it is built to dist/pwa/ (published as https://stopsopa.github.io/databases/pwa/).
//
//   xx pwa_dev       vite dev server, http://localhost:5174
//   xx pwa_build     typecheck + build to dist/pwa/
//   xx pwa_preview   serves the built one, http://localhost:4174 (the one Chrome offers to install)
//
// "xx build" builds it too, after the pages of the demos (which empty dist/ first).
// What pwa/src/ takes from the rest of the repository is hardlinked there: hardlinks.md, "xx hardlink".
export default defineConfig({
  root: import.meta.dirname,
  // relative addresses of everything: works from any directory of any host
  base: './',
  plugins: [react()],
  server: { watch: { ignored: ['**/__linked/**', '**/build/**', '**/cdn/**'] }, port: 5174 },
  preview: { port: 4174 },
  build: {
    outDir: '../dist/pwa',
    emptyOutDir: true,
  },
})
